# ஜோதிட நிபுணர் — Project Guide for Claude

இந்த file-ஐ எந்த புதிய Claude session-ம் தானாகப் படிக்கும். இதில் app-ன்
architecture, deploy அமைப்பு, மற்றும் "என்ன செய்யலாம் / என்ன செய்யக்கூடாது"
விவரங்கள் உள்ளன.

---

## 🎯 App என்ன?
Vedic astrology (ஜோதிடம்) web app — React + Vite. பிறப்பு விவரம் → முழு ஜாதகம்,
dasha, deep-analysis, backtest, பொருத்தம், தினப்பலன், AI பலன் (Claude).

## 🔐 மிக முக்கிய Architecture விதி (NEVER BREAK)
proprietary astrology **logic browser-க்கு போகக் கூடாது**. அது server-side-ல்
(Cloudflare Worker) மட்டுமே run ஆகி, **output மட்டுமே** client-க்கு வரும்.

```
Browser (thin client, src/)  ──Firebase idToken──▶  Cloudflare Worker (worker/)
   • UI + forms + display only                         • எல்லா engine (src/engine.js)
   • almanac.js = public panchangam only                • Claude API (secret key)
   • api.js = the ONLY bridge to server                 • returns output JSON only
```

- **`src/engine.js`** = proprietary engine (200 functions). இதை **client-ல் (App.jsx)
  import செய்யக் கூடாது**. Worker மட்டுமே import செய்யும் (`worker/src/compute.js`).
- **`src/almanac.js`** = client-side-ல் அனுமதிக்கப்பட்ட public panchangam/ephemeris
  subset மட்டும் (calendar, home strip, horai clock). Tree-shaking மூலம் proprietary
  functions bundle-லிருந்து விலகும்.
- **`src/api.js`** = Worker-க்கு அழைக்கும் bridge (apiCompute, apiPredict, apiDaily,
  apiBacktest, apiEventTiming, apiNakBhava, apiPorutham, apiEngine). எல்லா
  personalized கணக்கும் இதன் வழியே.
- **verify:** `npm run build` பிறகு `grep -c "புனர்ப்பு" dist/assets/index-*.js` → **0**
  ஆக இருக்க வேண்டும் (proprietary logic bundle-ல் இல்லை).

## 📁 File map
| File | என்ன | யார் தொடலாம் |
|------|------|-------------|
| `src/App.jsx` | **முழு UI + design** (React, styling, screens) | ✅ design வேலைக்கு இதுதான் |
| `src/components/BottomNav.jsx` | எல்லா பக்கங்களுக்கும் பொதுவான கீழ்ப்பட்டை (5 tabs) | nav மாற்றும்போது |
| `src/components/Onboarding.jsx`, `onboarding.css` | நுழைவுப் பக்கங்கள் (ஒரு பக்கத்தில் ஒரு கேள்வி): மொழி→பெயர்→கைபேசி→ஆண்/பெண்→தேதி→நேரம்→இடம். ஜாதகம் இங்கே கணக்கிடப்படுவதில்லை; விவரம் மட்டும் சேகரித்து `jn_profiles_v2`-இல் சேமிக்கும். `App.jsx` `SCREEN.ONBOARD` | நுழைவை மாற்றும்போது |
| `src/i18n/` (`index.js`, `ta.js`, `en.js`, `hi.js`) | மொழி அமைப்பு — தமிழ்/English/हिन्दी. `t(key,vars)`, `useLang()`, `getLang/hasLang/setLang`. `jn_lang`-இல் சேமிப்பு | ⚠ வாசகம் சேர்த்தால் மூன்று அகராதியிலும்; `node scripts/test-i18n.mjs` |
| `src/components/HomeScreen.jsx` | முகப்பு: தலைப்புப் படம் + "இன்றைய பஞ்சாங்கம்" அட்டை + 6 சேவை ஓடுகள் + கீழ் அலை (கீழே "ஒரு சேவை ஒரே இடத்தில்" விதி); பாணி `home.css` | முகப்பு மாற்றும்போது |
| `src/components/panchang-lite.js` | முகப்பு அட்டைக்கான civil தமிழ்த் தேதி (பொதுப் பஞ்சாங்கம்; `festivals.js` விதியுடன் ஒன்றே) | அரிதாக |
| `src/components/ToolsScreens.jsx` | பொதுச் சேவைகள்: 12 ராசி பலன் (இன்று–ஆண்டு), எண் கணிதம், பெயர் எழுத்துக்கள், பண்டிகைகள், நவகிரக வழிபாடு | புதிய கருவி சேர்க்கும்போது |
| `src/components/RemedyTab.jsx` | "பரிகாரம்" tab-இன் காட்சி (தரவு `/api/remedy-plan`-இலிருந்து; விற்பனை இல்லை) | பரிகாரத் திரை மாற்றும்போது |
| `src/components/names-data.js` | குழந்தைப் பெயர்ப் பட்டியல்: ஒலிவாரி ஆண்/பெண், ஒவ்வொன்றிலும் மூன்று நடை (`n` நவீனம், `c` நடுத்தரம், `t` பாரம்பரியம்); `SOUND_FAMILIES` = ஒரே தமிழ் எழுத்தைப் பகிரும் ஒலிகள் (திரை இணைத்துக் காட்டும்; ஒரு பெயர் குடும்பத்தில் ஒரு முறை மட்டும்). பொதுத் தரவு | ⚠ மாற்றினால் `node scripts/test-names.mjs` |
| `src/components/tools-data.js` | பொது அட்டவணைகள்: கௌரி பஞ்சாங்கம், வார சூலம், நட்சத்திர பாத எழுத்துக்கள், எண் கணிதம் | ⚠ ஆதாரத்துடன் சரிபார்த்தவை — மாற்றும்போது மீண்டும் சரிபார் |
| `src/almanac.js` | client public panchangam re-exports | அரிதாக |
| `src/api.js` | server bridge | endpoint சேர்க்கும்போது |
| `src/engine.js` | proprietary engine (server-only) | logic மாற்றும்போது (client-ல் import ❌) |
| `src/precision.js`, `bhava-phalam.js`, `deep-analysis.js`, `constants.js` | engine helpers (pure) | logic மாற்றம் |
| `src/life-areas.js` | **9 வாழ்க்கைப் பிரிவு விதி engine-கள்** (குழந்தை, கல்வி, செல்வம், சொத்து, வெளிநாடு, வணிகம், குடும்பம், சுயம், ஆன்மீகம்) — `deep-analysis.js`-இன் திருமணம்/ஆரோக்கியம்/தொழில் போன்ற அமைப்பு; ஒவ்வொரு காரணியும் பராசர ஹோரை verse (code comment-இல்) அல்லது engine கண்டறிந்த யோகம். `analyzeKeyLifeAreas` 12 பிரிவுகளைத் தரும் (`keyAreas`) → பலன்கள் tab, ஒருங்கிணைந்த பலன், AI அரட்டை. ctx: vargas (D2/D4/D7/D9/D10/D12/D20/D24 + varga லக்னம்), ஆரூட பதங்கள், சர காரகர்கள், யோகங்கள், தசை | ⚠ விதி மாற்றினால் `node scripts/test-life-areas.mjs`; காரணி உரை "<காரணம்> — <பலன்>" வடிவில் (பலன்கள் tab கோட்டுக்குப் பின் உள்ளதை மட்டும் காட்டும்) |
| `worker/src/*` | Cloudflare Worker (index, compute, prompt, auth, claude) | server logic/endpoints |
| `worker/src/relgraph.js` | கிரக உறவு வரைபடம் (`buildRelationshipGraph`): nodes = கிரகம்/வீடு/நட்சத்திரம்/தசை/கோசாரம், edges = ஆதிபத்யம்·இருப்பு·பார்வை·வீட்டுப் பார்வை·சேர்க்கை·பரிவர்த்தனை·நட்சத்திர அதிபதி·ஸ்தான அதிபதி·தசை·கோசாரம் — engine மதிப்புகளின் இணைப்பு மட்டும், புதிய விதி இல்லை. `/api/rel-graph`; `/api/integrated` Mode 2-இல் `graph` | ⚠ server-only; மாற்றினால் `node scripts/test-integrated.mjs` |
| `worker/src/remedy.js` | பரிகாரத் திட்ட விதிகள் (வேர்க் காரணம் → தேவை/தேவையில்லை, பலப்படுத்து/சாந்தி, ரத்தினத் தீர்ப்பு) | ⚠ server-only; விதி மாற்றினால் பல ஜாதகங்களில் வெளியீட்டைப் பார் |
| `worker/src/notify.js` | பயனரின் கருத்து/புகாரை உரிமையாளரின் WhatsApp-க்கு அறிவிப்பாக அனுப்புதல் (`/api/report-notify`; client: `src/report.js` `sendReport`) — எண் Worker ரகசியத்தில் மட்டும் | ⚠ மாற்றினால் `node scripts/test-notify.mjs`; கருத்து உரை + வகை தவிர வேறு தரவு அனுப்பாதே |
| `worker/src/festivals.js` | தமிழ்ப் பண்டிகை விதிகள் + civil தமிழ்த் தேதி | ⚠ மாற்றினால் `node scripts/test-festivals.mjs` (ஆதாரத் தேதிகளுடன் 4 ஆண்டு ஒப்பீடு) |
| `worker/src/vratham.js` | மாத விரத நாள் விதிகள் (சந்திரோதயக் கணக்கு உட்பட) | ⚠ மாற்றினால் `node scripts/test-vratham.mjs` (Drik சென்னை 2021–2030) |
| `src/firebase.js` | Auth (பெயரில்லா + Google இணைப்பு), ஜாதகங்களின் மேகப் பிரதி, புகார்/கருத்து, தரவு நீக்கம் (Firestore **lite** SDK) | கணக்கு வசதி மாற்றும்போது |
| `src/components/AccountExtras.jsx` | கணக்குப் பக்கம்: Google இணைப்பு, தனியுரிமை/விதிமுறை இணைப்புகள், கருத்து, "என் தரவை நீக்கு" | ⚠ Play Store கோரும் பகுதிகள் — நீக்காதே |
| `src/components/personas.js` | 8 AI உதவியாளர்கள் (பெயர், துறை, அறிமுகம், மாதிரிக் கேள்விகள், படம்) — key = `ask.js` தலைப்பு | உதவியாளர் சேர்க்க/மாற்ற; AI தொனி `worker/src/gemini.js` `PERSONA_STYLE` (அதே key) |
| `src/assets/personas/` | உதவியாளர் படங்கள் `<key>.webp` (இல்லையெனில் `sample.webp`) — README அங்கே | படம் சேர்த்தால் நிரல் மாற்றம் தேவையில்லை |
| `src/components/ReportBox.jsx` | AI/தானியங்கி பதிலுக்கான புகார்ப் பெட்டி (`ReportLink`, `AiTextFooter`) | புதிய AI உரை சேர்த்தால் அதன் கீழ் இதை வை |
| `worker/src/safety.js` | ஆலோசனைப் பாதுகாப்பு விதிகள் (தற்கொலை எண்ணம், ஆயுள்/மரணம், கருவின் பாலினம், மருத்துவ/முதலீட்டுக் குறிப்பு, AI வெளியீட்டுச் சோதனை, `AI_GUARDRAILS`) | ⚠ மாற்றினால் `node scripts/test-safety.mjs` |
| `src/sw-template.js` | service worker (build-இல் `/sw.js` ஆகும் — `vite.config.js`) | offline நடத்தை மாற்றும்போது |
| `public/privacy.html`, `terms.html`, `delete-data.html` | Play Store-க்கான சட்டப் பக்கங்கள் (நிலையான HTML) | ⚠ தரவு கையாளும் முறை மாறினால் இவற்றையும் புதுப்பி |
| `android/` | Play Store-க்கான Android app (Trusted Web Activity) — `android/README.md` | பதிப்பு உயர்த்தும்போது |
| `docs/PLAY-STORE.md`, `docs/play-store/` | Play வெளியீட்டு வழிகாட்டி, store உரை, Data safety பதில்கள், படங்கள் | வெளியீட்டின்போது |
| `index.html`, `public/` | HTML shell, PWA (`manifest.json`, icons, `.well-known/assetlinks.json`), `_headers` | design/meta |

## 🎨 Design வேலை எப்படி (இதுதான் அடிக்கடி தேவை)
App-ன் **முழு design (colors, layout, fonts, screens, animation)** `src/App.jsx`-ல்
உள்ளது (inline styles + `index.html`-ன் `<style>`). Design மாற்ற:
1. `src/App.jsx` (அல்லது `index.html`) edit செய்.
2. `npm run build` — build pass ஆகிறதா பார்.
3. branch-க்கு commit + push → website **தானாகவே** update ஆகும் (கீழே பார்).
Design மாற்றம் secure engine-ஐ தொடாது — பாதுகாப்பானது.

### 📐 வடிவமைப்பு விதிகள் (2026-11 CSS audit — புதிய திரை/பகுதி சேர்க்கும்போது பின்பற்று)
- எழுத்தளவு **≥ 11px** (நாட்காட்டிக் கலங்களில் 6px உரை இருந்தது — நீக்கப்பட்டது; கலத்தில் தேதி + நிறப் புள்ளிகள் மட்டும்).
- தொடக்கூடிய எதற்கும் உயரம் **≥ 36–40px** (`minHeight`); உரை-இணைப்புப் பொத்தான்களுக்கும்.
- "பின்" பொத்தான்: App.jsx-இல் `<BackLink />`, ToolsScreens-இல் `<Back />` — கையால் "← …" எழுதாதே.
- emoji வேண்டாம் (lucide icon அல்லது உரை மட்டும்); தலைப்புகளில் ஆங்கில அடைப்புக்குறி வேண்டாம்; `monospace` வேண்டாம்
  (எண்களுக்கு `fontVariantNumeric:"tabular-nums"`).
- **தமிழில் மட்டும் (பயனர் கோரிக்கை 2026-11 — மீறாதே):** பயனருக்குத் தெரியும் எந்த உரையிலும் (திரை, engine/worker வெளியீடு, PDF,
  AI பதில்) ஆங்கிலச் சொல், ஆங்கில எழுத்து, ஹிந்திச் சொல் வரக் கூடாது. விலக்குகள்: `AI`, `PDF`, `Google`, `TOPPER ASTRO` (சின்னம்),
  எண் கணிதத்தின் ஆங்கிலப் பெயர் உள்ளீடு, சட்டப் பக்கங்களில் நிறுவனப் பெயர்கள்.
  - வழக்குச் சொற்கள்: transit → கோசாரம்; activation/trigger → தூண்டல்; window → காலம்; engine → கணிப்பு முறை; classical → பாரம்பரிய;
    BPHS → பராசர ஹோரை; KP → கிருஷ்ணமூர்த்தி பத்ததி/முறை; SAV/BAV → சர்வாஷ்டகவர்க்கம்/அஷ்டகவர்க்கம்; D9, D10… → நவாம்சம், தசாம்சம்…
    (குறியீடு வேண்டாம்); A1… → லக்ன பதம்…; app → செயலி; tab → பகுதி; Sade Sati → ஏழரைச் சனி (விரய/ஜென்ம/பாதச் சனி).
  - ரத்தினம், பொருத்தம், அயனாம்சம் போன்றவற்றின் `…En` புலங்களைத் திரையில் காட்டாதே. நேரம்: `to24h()` (AM/PM வேண்டாம்).
  - AI பதில்: `AI_GUARDRAILS` தமிழ் மட்டும் கோருகிறது; `tamilOnly()` + `latinWords()` + `stripLatin()` (safety.js) சேவையகத்தில் வடிகட்டும்.
  - சரிபார்ப்பு (scratchpad கருவிகள், repo-வில் இல்லை): மூலநிரலின் கலப்பு உரைகளை `@babel/parser` கொண்டு பட்டியலிடு; சேவையக வெளியீட்டை
    பல ஜாதகங்களுக்கு ஓட்டி Latin எழுத்துள்ள புலங்களைப் பார்; எல்லாத் திரைகளையும் Playwright-இல் நடந்து DOM உரையில் `[A-Za-z]` தேடு.
- **விளக்கம் வேண்டாம், நேரடியாகச் சொல் (பயனர் கோரிக்கை 2026-11 — மீறாதே):** "எப்படித் தீர்மானிக்கப்பட்டது", "ஏன் முக்கியம்",
  "இந்தக் கணக்கு … அடிப்படையில்", சூத்திரம்/எடை (30% + 25% …), நூல் மேற்கோள் ("பராசர ஹோரை அத். 27", "கிருஷ்ணமூர்த்தி முறை"),
  "சரிபார்க்கப்பட்ட விதிகள்", "கணிப்பு வலு", "ஆராய்ந்து சொல்கிறேன்" போன்ற **முறை விளக்க வரிகளைத் திரையிலோ, சேவையக வெளியீட்டிலோ,
  PDF-இலோ, அரட்டைப் பதிலிலோ சேர்க்காதே**. ஜோதிடர் நேரில் சொல்வது போல — முடிவு, காலம், செய்ய வேண்டியது மட்டும். பரிகாரப் பகுதி:
  தோஷ நிலை → "உங்களுக்கான பரிகாரங்கள்" (காரணம் ஒரு வரி, செய்ய வேண்டியவை, தொடங்கும் நாள், ரத்தினத் தீர்ப்பு) → தேவையில்லாதவற்றின்
  பெயர்கள் மட்டும். அப்படியே இருக்க வேண்டியவை: AI அறிவிப்பு ("AI உதவியாளர்; மனித ஜோதிடர் அல்ல"), மருத்துவ/முதலீட்டு/ரத்தின
  எச்சரிக்கைகள், "ஒரு நாள் வேறுபடலாம்" போன்ற ஒரு வரிக் குறிப்பு, அட்டவணையைப் படிக்கத் தேவையான சிறு சொல் விளக்கம்.
- அகல அட்டவணை: `<div className="jn-xscroll" style={{overflowX:"auto"}}>` (விளிம்பு நிழல் குறிப்பு); முக்கிய நெடுவரிசை முதலில்.
- "ஆழம்" பகுதியின் பாணி (29 பக்கங்களுக்கும் ஒன்றே): தலைப்பு = 15px bold navy + இடப்பக்கம் 3px accent கோடு;
  அட்டை padding 16; உள் பெட்டி radius 12; நிலை நிறங்கள் — நல்லது `#eaf5ef/#cfe6da/#2e7d5b`, கவனம் `#fbeeed/#f0d6d3/#c0564f`,
  நடுநிலை `#f8f3e6/#e9dcc0/#7d6a3f`, பொது `#f5f7fb/#e3e8f2`. புதிய நிறம் சேர்க்காதே.
- கிரகம் × வர்க்கம் அட்டவணை: `<VargaGrid />` (சுருக்க ராசிப் பெயர் `rashiShort`); பல நெடுவரிசை உள்ள பட்டியல் = அட்டவணை அல்ல,
  வரிசை அட்டைகள் (கோசாரம், அவஸ்தை, பாவ சக்கரம், ஷட்பலம் போல). engine-இன் "4:38 PM" நேரங்கள் `to24h()` வழியே.
- Premium பக்கம் `PAYMENTS_ENABLED` true ஆனால் மட்டும் இணைக்கப்படும்; இல்லையேல் கணக்குப் பக்கத்தில் "எல்லாம் இலவசம்" குறிப்பு.
- திதி/நட்சத்திரம் காட்டும் இடங்களில் `dayPanchang()` (panchang-lite.js) — உதய காலத் திதி + "… வரை · பின் …"; முகப்பு,
  நாட்காட்டி, தினப்பலன் மூன்றும் ஒரே மதிப்பைக் காட்ட வேண்டும்.

### 🧭 Navigation அமைப்பு (App.jsx)
- எல்லா பக்க மாற்றங்களும் `handleNav(key)` வழியே (Home cards, `BottomNav`, Advisory).
- **ஒரு சேவை ஒரே இடத்தில் (பயனர் கோரிக்கை — மீறாதே):**
  - கீழ்ப்பட்டை = முகப்பு · தினப்பலன் · ஜாதகம் · ஆலோசனை · கணக்கு. இவற்றுக்கு முகப்பிலோ வேறு பக்கத்திலோ
    மீண்டும் அட்டை/பொத்தான் வைக்காதே (hamburger menu, "ஜாதகம் பார்க்க", "இன்றைய ராசிபலன்" போன்றவை நீக்கப்பட்டன).
  - முகப்பு = "இன்றைய பஞ்சாங்கம்" தகவல் அட்டை (நாட்காட்டிக்கு ஒரே நுழைவு) + 6 ஓடுகள்: 12 ராசி பலன், திருமண பொருத்தம்,
    எண் கணிதம், குழந்தை பெயர், பண்டிகைகள், நவகிரக வழிபாடு. புதிய பயனருக்கு மட்டும் "ஜாதகத்தை உருவாக்குங்கள்" அட்டை.
    தோற்றம் = பயனர் கொடுத்த மாதிரிப் படம் (2026-11): மேலே தலைப்புப் படம் `/logo/home-banner.webp` (வானம், மலை, ராசி வளைவு,
    "Topper Astro" சின்னம் — படத்திலேயே), பச்சை–தங்க நிறங்கள், வண்ண ஓடுகள், கீழே அலை `/logo/home-wave.webp` (கீழ்ப்பட்டைக்குப்
    பின்னால் அதே நிறம்). பாணி `home.css` `.home-v2`. வாசகம், ராசிச் சக்கரம், "வணக்கம்" வரி இப்போது இல்லை — மீண்டும் சேர்க்காதே.
    **"இன்றைய பஞ்சாங்கம்" அட்டை = தினசரித் தேவைகள் எல்லாம் ஒரே இடத்தில் (பயனர் கோரிக்கை 2026-11):** இன்றைய விசேஷம் + வரும்
    ஒரு வார விரத/பண்டிகை (தங்கப் பட்டை; `homeSpecial` — ஆண்டுப் பட்டியல் `/api/festivals` + `/api/vratham`, `jn_specials`-இல்
    சேமிப்பு; கிடைக்காவிட்டால் பட்டை வராது), "இப்போது" நிலை (பச்சை/சிவப்பு, நிமிடத்துக்கு ஒரு முறை), திதி · நட்சத்திரம் · யோகம் ·
    கரணம், **நல்ல நேரம்** (பச்சை — கௌரி பஞ்சாங்கத்தின் நல்ல பாகங்கள்; ராகு காலம்/எமகண்டம்/குளிகை அவற்றிலிருந்து கழிக்கப்படும்,
    அதனால் இரு பட்டியலும் முரண்படா), **தவிர்க்க வேண்டிய நேரம்** (சிவப்பு), சூலம் · சந்திராஷ்டம ராசி · உதயம்–அஸ்தமனம். எல்லாம்
    சாதனத்திலேயே (almanac) — இணையம் இல்லாமலும் வர வேண்டும். புதிய தினசரித் தகவல் = இந்த அட்டையில் ஒரு பிரிவு; தனி அட்டை வேண்டாம்.
    சின்னம்: எல்லா இடத்திலும் `/logo/topper-astro.webp` (தொடக்கத் திரை, ஆலோசனைப் பக்கம், பிழைத் திரை) — பழைய சின்னப் படங்களைப்
    பயன்படுத்தாதே.
  - "எல்லா சேவைகளும்" பக்கம் நீக்கப்பட்டது. புதிய பொதுச் சேவை = முகப்பில் ஒரு ஓடு மட்டும்; ஜாதகம் சார்ந்தது = ஜாதகப்
    பக்கத்தின் tab / "ஆழம்" பட்டியலில் மட்டும்.
  - முதன்மை tabs-இல் (தினப்பலன், ஜாதகம், ஆலோசனை, கணக்கு) "பின்" பொத்தான் இல்லை; துணைப் பக்கங்களில் "← பின்" மட்டும்.
- **நுழைவு (ஒரு பக்கத்தில் ஒரு கேள்வி — உரிமையாளர் கோரிக்கை 2026-11):** `SCREEN.ONBOARD` (`Onboarding.jsx`). SPLASH பிறகு:
  விவரம்+மொழி இல்லை → முழு நுழைவு; மொழி மட்டும் இல்லை (பழைய பயனர்) → மொழிப் படி மட்டும்; இல்லையேல் முகப்பு. நுழைவில் **ஜாதகம்
  கணக்கிடப்படுவதில்லை, காட்டப்படுவதும் இல்லை** — விவரம் சேமிக்கப்படும்; ஜாதகப் பகுதியைத் திறக்கும்போதுதான் கணக்கு. கைபேசி எண்
  புதிய புலம் (`formData.phone`, profile-இல் `phone`). நேரம்: மணி+நிமிடம்+காலை/மாலை கட்டாயம், வினாடி விருப்பம்.
- **மூன்று மொழி (தமிழ்/English/हिन्दी — 2026-11):** `src/i18n/`. திரையில் வரும் வாசகங்கள் `t("key")` வழியே. **இப்போது மொழிபெயர்க்கப்பட்டது:**
  நுழைவுப் பக்கங்கள், கீழ்ப்பட்டை, கணக்குப் பக்க மொழித் தேர்வு, AI அறிவிப்பு. **இன்னும் தமிழ் மட்டும் (கட்டம் 2/3):** ஜாதகப் பலன்,
  தினப்பலன், பரிகாரம், 12 ராசி, பொருத்தம், பண்டிகை, ஆழம் 29, PDF, பெயர்கள், சட்டப் பக்கங்கள், AI பதில் உரை. en/hi பயனருக்கு அவை
  இன்னும் தமிழில் தெரியும். புதிய திரை வாசகம் = மூன்று அகராதியிலும் சேர் (`ta.js`/`en.js`/`hi.js`), `t()` வழியே காட்டு.
  ⚠ "தமிழில் மட்டும்" பழைய விதி மாறுகிறது: இனி **தேர்ந்த மொழியில் மட்டும், கலப்பில்லாமல்** (`test-i18n.mjs` ஒவ்வொரு மொழியிலும் வேற்று எழுத்து இல்லை என்று சோதிக்கும்).
- **கைபேசியின் "பின்" பொத்தான்:** `goTo()` ஒவ்வொரு திரை மாற்றத்தையும் உலாவி வரலாற்றில் பதிகிறது (`navStack`): முகப்பு = வேர்,
  tab → tab = மாற்றீடு, LOADING தங்காது, "ஆழம்" பகுப்பாய்வு = தனிப் பதிவு. திரை மாற்ற `setScreen` நேரடியாக அழைக்காதே —
  `goTo` மட்டும்; இல்லையேல் Android app-இல் "பின்" அழுத்தினால் app மூடிவிடும்.
- ஜாதக முடிவுப் பக்கம் 6 உள்-tabs: `resultTab` = summary | chart | palan | dasha | remedy | deep.
  "ஆழம்" tab-இன் 29 பகுப்பாய்வுகள் `DEEP_GROUPS` பட்டியலில் (key = `advancedView`).
- `openResultView(view)` / `openDailyAuto()` — ஜாதகம் இல்லை அல்லது வேறு சுயவிவரத்துடையது
  எனில் (`chartIsCurrent()` = false) முதலில் கணக்கிட்டுத் திறக்கும். புதிய பக்கம்/இணைப்பு
  சேர்த்தால் இவற்றையே பயன்படுத்து — `goTo(SCREEN.RESULT/DAILY)` நேரடியாக அழைக்காதே.
- காட்சிக்கு மட்டுமான உரை மெருகு: `stripEmoji`, `taText`, `calmTone` (engine output மாறாது).
- பிறப்பு விவரம் இல்லாமலும் app முகப்பில் திறக்கும்; பொதுச் சேவைகள் (12 ராசி பலன், பஞ்சாங்கம்,
  எண் கணிதம், பெயர் எழுத்து) உடனே பயன்படும். தனிப்பட்டவை (ஜாதகம், தினப்பலன், chat) FORM கேட்கும்.

### 🧩 Worker endpoints (engine கணக்கு — `worker/src/compute.js` + `index.js`, bridge `src/api.js`)
- `/api/rasi-palan` — ராசி (0–11) அடிப்படை அன்றைய கோசார பலன்; பிறப்பு விவரம் தேவையில்லை.
- `/api/muhurta-month` — மாதத்தின் ஒவ்வொரு நாளுக்கும் சுப மதிப்பு, பஞ்சகம்; ஜென்ம நட்சத்திரம்/ராசி
  கொடுத்தால் தாரா பலம், சந்திராஷ்டமம் (நாட்காட்டி "முக்கிய நாட்கள்").
- `/api/alt-dashas` — யோகினி, அஷ்டோத்தரி, **காலசக்கர** தசை (தசா tab). காலசக்கரம் (`calculateKalachakraDasha`, engine.js, 2026-12-01) = பராசர ஹோரை அத். 46
  verses 52–100-இலிருந்து (archive.org OCR + saravali.github.io அட்டவணைகள் — 16 வரிசையும் ஒத்தவை): நட்சத்திர-பாதம் → சவ்ய/அபசவ்ய → 4 chakra
  (அசுவினி/பரணி/ரோகிணி/மிருகசீரிஷம்) → 9-ராசி வரிசை, ராசி ஆண்டுகள் (அதிபதியின்: 7/16/9/21/5/9/16/7/10/4/4/10), பரமாயுள் 100/85/83/86,
  தேகம்/ஜீவன், balance = பாதத்தின் கழிந்த பகுதி × பரமாயுள், cyclic தொடர்ச்சி (BPHS-இன் சொந்த example), antardasa = MD ராசியிலிருந்து அதே வரிசை
  (பரமாயுள் விகிதம்), gati (மண்டூகி/மர்க்கடி/சிம்மாவலோகனம்). BPHS-இன் இரு worked example-களும் `test-engine.mjs`-இல் golden. ⚠ பிறப்பு நேரம்/அயனாம்சத்துக்கு
  மிக உணர்திறன் (ஒரு பாதம் = 3°20′); progressive variants (saravali) implement செய்யவில்லை.
- `/api/rasi-period` — ராசி பலன் வாரம் / மாதம் / ஆண்டு: அந்தக் காலத்தின் கோசாரக் கணக்கு (கட்டுரை அல்ல).
- `/api/festivals` — ஓர் ஆண்டின் 27 தமிழ்ப் பண்டிகைகள். விதிகள் `scripts/fixtures/tamil-festivals-ref.json`
  (Drik Panchang, **சென்னை** `geoname-id=1264527`, 2025–2028 + சிலவற்றுக்கு 2021–2030) உடன் பொருந்தியவை மட்டும்.
  ⚠ Drik பக்கங்கள் இடம் கொடுக்காவிட்டால் புது தில்லிக்குக் கணக்கிடும் — ஆதாரம் எடுக்கும்போது சென்னை id கட்டாயம்.
- `/api/vratham` — ஓர் ஆண்டின் மாத விரத நாட்கள் (`worker/src/vratham.js`): அமாவாசை, பௌர்ணமி, ஏகாதசி (ஸ்மார்த்த), பிரதோஷம்,
  மாத சிவராத்திரி, சங்கடஹர சதுர்த்தி (சந்திரோதய நேரத்துடன்), சதுர்த்தி, கிருத்திகை. ஒவ்வொரு விதியும் Drik (சென்னை) 2021–2030
  தேதிகளுடன் பொருந்துகிறது (`scripts/fixtures/vratham-ref.json`, `node scripts/test-vratham.mjs`). **சஷ்டி வேண்டுமென்றே
  இல்லை** — தமிழ் நாட்காட்டிகள் Drik விதியுடன் மூன்றில் ஒரு மாதம் வேறுபடுகின்றன; எந்த விதியும் முழுமையாகப் பொருந்தவில்லை.
  நாட்காட்டியின் புள்ளிகள்/குறிகளும் இதே பட்டியலிலிருந்து (`calVratham`); இணையம் இல்லையெனில் உதய காலத் திதிக் குறிகள்.
- `/api/remedy-plan` — பரிகாரத் திட்டம் (`worker/src/remedy.js`). எல்லாக் கிரகத்துக்கும் பரிகாரம் சொல்வதில்லை:
  (1) கிரகம் உண்மையில் பாதிக்கப்பட்டுள்ளதா, (2) அது ஜாதகருக்கு முக்கியமா (லக்னாதிபதி, நடப்பு/வரும் தசை புக்தி,
  கவனம் கோரும் பகுதியின் அதிபதி/காரகன்), (3) லக்னத்துக்கு சுபனா பாபனா (பலப்படுத்து + ரத்தினம் சரி / சாந்தி + ரத்தினம்
  வேண்டாம்) என்று பார்த்து அதிகபட்சம் 4 முதன்மைப் பரிகாரம்; மீதி "விரும்பினால்"; தேவையில்லாதவை தனிப் பட்டியல்.
  செவ்வாய் தோஷம், கால சர்ப்பம், சனி கோசாரம் தனி மதிப்பீடு. **விற்பனை/கட்டண இணைப்பு சேர்க்கக் கூடாது.**
  "ஆழம்" பட்டியலின் `remedies` = ஒன்பது கிரகப் பொது அட்டவணை மட்டும் (தனிப்பட்ட தீர்ப்பு அல்ல).
- `/api/navagraha` — engine-இன் நவகிரக பரிகார அட்டவணை (மந்திரம், கோயில், ரத்தினம், தானம்).
- `/api/integrated` (2026-12-01) — ஒருங்கிணைந்த பலன் (`worker/src/integrate.js`; அட்டவணை `worker/src/topics18.js`: 18 பிரிவு = 12 வாழ்க்கைப் பிரிவு
  + 6 module). `category` கொடுத்தால் Mode 1 (ஒரு பிரிவு), இல்லையேல் Mode 2 (எல்லாம்). **நிகழ்வு காலம் இரு Mode-இலும்** (2026-12-01; 8 timing scan ≈ 130 ms):
  `timing = {mood (health → caution = கவனக் காலம்), promise, windows ≤3 (start/end/md/ad/confidence/sub = முதல் பிரத்யந்தர நுண்-காலம்), next}`; `property`-க்கும் eventKey. Mode 2 கூடுதலாக
  `overview` = {strong, care (tone-வாரியாக ≤5), activates (தசை/புக்தி அதிபதி பிரிவின் வீட்டதிபதி/காரகன் ஆக இருக்கும் பிரிவுகள் — இருப்பு மட்டும் போதாது), upcoming (ஒவ்வொரு பிரிவின் `next` காலவரிசையில்),
  doshas (நிலவும்), reading (12 பிரிவுக்கு ஒரு வரி: தீர்ப்பு + அடுத்த காலம்)} — block மதிப்புகளின் தொகுப்பு மட்டும். "ஆழம்" பக்கம் மேலே "முழு வாழ்க்கைச் சுருக்கம்" அட்டை + ஒவ்வொரு பிரிவிலும் சாதக/கவனக் காலம். ஒவ்வொரு வாழ்க்கைப் பிரிவும்: வீடுகள்
  (அதிபதி, நிலை, செயல்முறைத் தன்மை, இணைப்புப் பலம் %, SAV/சோதித்த SAV, குடியிருப்போர்), காரகர், ஆதரவு/எதிர் காரணிகள் (±1 — deep-analysis-இன் அதே
  வரம்புகள்), முரண்பாடு + தீர்வு (தசை முதன்மை / பலம் / வீட்டு ஆதரவு), தசை-புக்தி தொடர்பு, மெதுவான கிரகக் கோசாரம், தோஷம், நட்சத்திர-பாவக இணைப்பு, verdict
  (marriage/health/career → `analyzeKeyLifeAreas`-இன் verdict அப்படியே; மற்றவை score-இலிருந்து). **புதிய ஜோதிட விதி இல்லை** — இருக்கும் engine
  மதிப்புகளின் இணைப்பு. `computeConsultation(...).integrated` = கேள்வியின் பிரிவுக்கான block (ask.js இன்னும் உரையில் பயன்படுத்தவில்லை — Mode 1 hook).
  "ஆழம்" → "ஒருங்கிணைந்த பலன்" (on demand, `apiIntegrated`). சோதனை `scripts/test-integrated.mjs` (structure, invariants, Latin-free text).
- `/api/period-forecast` (2026-12-01) — பிறப்பு-சார்ந்த வார (7 நாள்) / மாத (30 நாள்) கோசாரம் (`calcPeriodForecast`, engine.js): ஒவ்வொரு கிரகத்தின்
  ராசி, சந்திரனிலிருந்து இடம், கோசாரப் பலன் (தொடக்கம்/முடிவு), ராசி மாற்றத் தேதிகள், transit ராசியின் BAV பிந்து, தாரா பலம் (பிறப்பு நட்சத்திரத்திலிருந்து 9-சுழற்சி)
  + சந்திராஷ்டம நாட்கள், தசை/புக்தி (மாற்றம் உள்ளே வந்தால் தேதி). "ஆழம்" → "வார / மாத கோசாரம்" (`apiPeriodForecast`). 12 ராசி பலன் வாரம்/மாதம்
  (`/api/rasi-period`) ராசி-level; இது பிறப்பு-level.
- `/api/time-sensitivity` (2026-12-01) — **பிறப்பு நேர உறுதி** (`calcTimeSensitivityScan`, engine.js): ±180 நிமிடத்தில் லக்னம், சந்திர ராசி, ஜென்ம நட்சத்திரம்
  (விம்சோத்தரி), பாதம் (காலசக்கரம்/நவாம்சம்) [முதன்மை] + நவாம்ச/தசாம்ச/ஷஷ்டியம்ச லக்னம் [வர்க்கம்] எத்தனை நிமிடம் முன்/பின் எதுவாக மாறும் (நிமிட scan → வினாடி bisect,
  in-Worker engine lightweight). `status`/`statusKey` முதன்மைக் காரணிகளால் மட்டும் (≥15 நிமி உறுதி · 5–15 கவனம் · <5 மிக உணர்திறன்); D60 லக்னம் 2 நிமிடத்துக்கு ஒரு முறை
  மாறுவது இயல்பு. "ஆழம்" → "பிறப்பு நேர உறுதி" (charts குழு முதல்). பழைய `calcBirthTimeSensitivity(h)` (±° மதிப்பீட்டு எச்சரிக்கை, `btSensitivity`) அப்படியே உள்ளது.
  தசா tab காலசக்கரம்: `padaMargin` ≤15 நிமிடம் எனில் ஒரு வரிக் குறிப்பு (`dasha.kc.margin`). **வினாடி (2026-12-01):** பயனர் கொடுக்கும் வினாடி இப்போது
  client `finalTime` "HH:MM:SS" → `normalizeBirth` (`:SS` விருப்பம்) → `fetchSwiss` `second=` → backend `compute_horoscope(..., second)` → engine `generateHoroscope`/`jdUtOf`
  → தசை anchor Date வரை முழுப் பாதையிலும் பயன்படும் (முன்பு எங்கும் பயன்படாமல் இருந்தது). `birthKey`-இல் `sec` உள்ளது.
- `/api/rectify` (2026-12-01) — **பிறப்பு நேரத் திருத்தம்** (`calcBirthTimeRectification`, engine.js): பயனரின் நடந்த நிகழ்வுகள் (≤8; வகை = `EVENT_TOPICS`
  key, தேதி ISO) → ±rangeMin (10–180) நிமிடம் 1-நிமிட candidate scan. ஒவ்வொரு candidate-க்கும் backtest-இன் **அதே** விதி (`buildActivationWeights` →
  தசை/புக்தி/பிரத்யந்தர எடை, குரு+சனி கோசாரம், குரு பெயர்ச்சி) + வர்க்க bonus 0.5 (திருமணம்: நவாம்ச 7-ஆம் அதிபதி; குழந்தை: நவாம்ச 5; தொழில்: தசாம்ச 10 = தசை/புக்தி
  அதிபதி). தசை அதிபதிகள் `vimshottariLordsAt` (மரத்தைக் கட்டாமல் — `calculateDasha`-வுடன் சோதிக்கப்பட்டது). வெளியீடு: `given` (fits?), `best` + `zone`
  (best−1 புள்ளிக்குள் தொடர்ச்சியான பகுதி, கொடுத்த நேரத்துக்கு அருகில்), `segments` (லக்னம் வாரியாக max %), `events` (atGiven/atBest md/ad/score), `skipped`
  (பிறப்புக்கு முன்/எதிர்காலம்/அறியாத வகை/தேதி தவறு). **பரிந்துரை மட்டும்** — "கொடுத்த நேரம் பொருந்துகிறது" / "மாற்று நேரம் பரிந்துரை". "ஆழம்" → "பிறப்பு நேரத் திருத்தம்":
  நிகழ்வு வரிசைகள் (சாதனத்தில் `jn_rectify_events`, ஜாதகம் வாரியாக), "{time} நேரத்தைப் பயன்படுத்து" → படிவ நேரம் மாற்றி (`applyRectifiedTime`, `pendingApplyRef` +
  useEffect) ஜாதகம் மீண்டும் கணக்கு. நிகழ்வுத் தேதிகள் சேவையகத்தில் சேமிக்கப்படுவதில்லை. ⚠ Scan in-Worker engine-இல் (Swiss அல்ல — ≤0.05° வேறுபாடு பொருட்படாது).
- `/api/transit-table` (2026-12-01) — **கோசார அட்டவணை** (`calcTransitTable`, engine.js): ஒரு மாதம், ஒவ்வொரு நாள் 06:00-க்கு 9 கிரக நிலை (ராசி/பாகை/நட்சத்திரம்/பாதம்/
  வக்ரம் = நாள்-நாள் வேறுபாடு), பிறப்பு சந்திரன்/லக்னத்திலிருந்து வீடு, ராசி/நட்சத்திர மாற்றங்கள் நிமிடத்துக்கு bisect. "ஆழம்" → timing → "கோசார அட்டவணை" (மாத நகர்த்தல்; சந்திரன் மாற்றங்கள்
  toggle). பிறப்பு விவரம் தேவை (சூழலுக்கு) — பொதுச் சேவை அல்ல.
- `/api/compare` (2026-12-01) — **ஜாதக ஒப்பீடு** (`computeCompare`, compute.js): இரு பிறப்பு {a, b} → இருவரின் சுருக்கம் (லக்னம், சந்திரன், நட்சத்திரம், 9 கிரகம் + வீடு, நடப்பு தசை/புக்தி),
  ஒருவரின் கிரகங்கள் மற்றவரின் வீடுகளில் (இரு திசையும்), ஒரே ராசி / எதிர் ராசி இணைப்புகள், சந்திர/லக்ன இடைவெளி. திருமணப் பொருத்தம் தனியே (`/api/porutham`). "ஆழம்" → special →
  "ஜாதக ஒப்பீடு" (சேமித்த வேறு ஜாதகம் `profiles`-இலிருந்து; `birthOfProfile` 12h→24h + வினாடி). தீர்ப்பு உரை இல்லை — அமைப்பு மட்டும்.
- **12 வாழ்க்கைப் பிரிவு engine-கள் (2026-12-01):** `keyAreas` = marriage · health · career (deep-analysis.js) + children · education · wealth · property · foreign · business ·
  family · self · spirituality (`src/life-areas.js`). ஆதாரங்கள் (Santhanam BPHS உரை படித்து, verse code comment-இல்): குழந்தை அத். 16 + சப்தாம்சம்; கல்வி அத். 7, 12.5, சரஸ்வதி/புத-ஆதித்ய
  யோகம், சதுர்விம்சாம்சம்; செல்வம் அத். 13, 22, 41.16, 42 (தரித்திர யோகம்), 7.13 ஹோரை; சொத்து அத். 15, சதுர்த்தாம்சம்; வெளிநாடு அத். 23.11–12 (+ 9/12 இணைப்பு; verdict = வாய்ப்பு அளவு);
  வணிகம் 7/10/11 அதிபதிகள், புதன், அமாத்யகாரகன், தசாம்சம்; குடும்பம் அத். 15.6–7, 20.3–11, 13.13, 14.1–3, துவாதசாம்சம்; சுயம் அத். 12.1–7, 33.9–11 காரகாம்சம், ஆரூட லக்னம்; ஆன்மீகம் அத். 23.10,
  79.2, 20.1–2, 33.8, விம்சாம்சம். score = Σ காரணி எடை (±1/±2); verdict ≥3/≥1/≥−1 — மூன்று பிரிவுகளில் (வெளிநாடு, வணிகம், ஆன்மீகம்) குறைந்த score = "தீமை" அல்ல, அதனால் சிவப்பு இல்லை.
  `topics18.js` ஒவ்வொரு வாழ்க்கைப் பிரிவுக்கும் `keyArea` → ஒருங்கிணைந்த பலனின் verdict இப்போது 12-க்கும் deep. பலன்கள் tab `LIFE_AREAS` (bhava-phalam.js) +5 அட்டை (குழந்தை, சொத்து,
  வணிகம், வெளிநாடு, ஆன்மீகம்; குடும்பம் ஒருங்கிணைந்த பலனில் மட்டும்); `AREA_STYLE`/`PERSONA_FOR_AREA` விரிவு. அரட்டை: `computeConsultation` keyAreas-இல் `travel`→foreign, `general`→self.
  சோதனை `scripts/test-life-areas.mjs` (5 ஜாதகம் × 9 பிரிவு invariants + விதித் தூண்டல்கள்: 16.1, 13.4, 42.2, 79.2, 15.4, 23.11–12, 12.1).
- **வீட்டு முறைகள் (2026-12-01):** `calcHouseCusps(system, asc, mc, armc, obliquity, lat)` — whole · equal · **sripati** (Porphyry trisection; cusps = பாவ மத்யம்,
  சந்தி = நடுப்புள்ளி — chalit) · **placidus** (KP; classical semi-arc iteration; RA→longitude tropical ஆதலால் அயனாம்சம் கழிக்கப்படும்; |lat| ≥ 66° → sripati fallback).
  `calcBhavaHouses(placements, cusps, "madhya"|"cusp")`. `generateHoroscope` இப்போது `mcFullLong`, `armc`, `obliquity` தரும்; backend-உம் `mc/armc/obliquity`
  தரும் (`parseBackendResponse`; இல்லையேல் Worker engine-இலிருந்து). 303 பிறப்புகளுக்கு Swiss `houses_ex` 'O'/'P' cusps-உடன் ≤0.01° (`test-swiss-cross.mjs`; fixture `cuspsO/cuspsP/mc/armc/obliquity`).
  `report.houseSystems = {mc, sripati, placidus (cusps-இல் subLord/nakLord — KP cuspal sub-lord), equal}`; "ஆழம்" → பாவ சக்கரம்: ஸ்ரீபதி (இயல்பு) / பிளாசிடஸ் / சமபாவம் toggle.
  பழைய `calcBhavaChart` (equal) அப்படியே.
- **உபக்கிரகங்கள் (2026-12-01):** `calcUpagrahas` — பராசர ஹோரை அத். 3 v.61–70 (Santhanam உரை படித்து): தூமம் = சூரியன்+133°20′, வியதீபாதம் = 360−தூமம், பரிவேஷம் = +180,
  இந்திரசாபம் = 360−பரிவேஷம், உபகேது = +16°40′ (உபகேது+30 = சூரியன்); கால வேளைகள் = பகல்/இரவு 8 பகுதி, நாள் அதிபதியிலிருந்து (இரவு: 5-ஆம் அதிபதி), காலன்/மிருத்யு/அர்த்தப்பிரகரன்/
  யமகண்டகன்/குளிகன் = பகுதி **தொடக்க** லக்னம் (v.70); மாந்தி = சனி பகுதியின் **நடு** (saravali default; நூல்கள் வேறுபடும்). குளிகன் = பழைய `calcGulikaPosition`. `report.upagrahas`;
  "ஆழம்" → special → "உபக்கிரகங்கள்".
- **சுதர்சன சக்கரம் (2026-12-01):** `calcSudarshanaChakra` — அத். 74 v.4–9, 19–23: லக்னம்/சந்திரன்/சூரியன் மூன்று வட்டங்கள்; ஆண்டுக்கு ஒரு பாவம் (1-ஆம் பாவம் முதல், 12 ஆண்டு சுழற்சி),
  மாதத்துக்கு ஒரு பாவம் (ஆண்டின் பாவத்திலிருந்து); `applicable` = மூன்றும் வேறு ராசி (v.19–20 — இல்லையேல் ராசி சக்கரத்தின்படி). பலன் உரை இல்லை — அமைப்பு மட்டும். `report.sudarshana`;
  "ஆழம்" → timing → "சுதர்சன சக்கரம்".
- **பராசர சர தசை (2026-12-01):** `calcParasaraCharaDasha` — P.V.R. நரசிம்ம ராவ், "Unlocking the Power of Parasara's Chara Dasa" (vedicastrologer.org/articles/pp_chara_dasa.pdf):
  seed = லக்னம்/சந்திரன்/சூரியன் ராசிகளில் அதிபதி வலுவானது (ஆட்சி/உச்சம்/மூலத்திரிகோணம் → சேர்க்கை எண்ணிக்கை → திரிகோணம் → கேந்திரம் → பாகை; அஸ்தங்கம்/ஆழ் நீசம் பலவீனம்; (g) oddity tie),
  திசை = seed-இன் 9-ஆம் ராசி odd-footed (மேஷ/ரிஷப/மிதுன/துலா/விருச்சிக/தனுசு) → நேர்; ஆண்டு = ராசியிலிருந்து அதிபதி வரை எண்ணிக்கை−1 (odd-footed நேர், even-footed மாறு), அதிபதி
  ராசியிலே → 12, உச்ச/நீச திருத்தம் இல்லை; விருச்சிகம்/கும்பம் இரு அதிபதிகள் (ராவ் விதிகள் 1–6). மகா தசை மட்டும் (கட்டுரை அந்தர தசை தரவில்லை). `/api/alt-dashas` → `parachara`;
  தசா tab "சர தசை". ⚠ கட்டுரையின் உதாரணங்கள் Pushya-paksha அயனாம்சம் + அவரின் வர்க்க வரையறைகளில் (D7 வேறுபடுகிறது) — golden ஒப்பீடு சாத்தியமில்லை; விதிகள் மட்டும் சோதனை.
  பழைய `calcCharaDasha` (K.N. ராவ் வகை) அப்படியே.
- **நாராயண தசை (Rath, 2026-12-01):** `calculateNarayanaDasha` — விதிகள் Sanjay Rath-இன் "Crux of Vedic Astrology — Timing of Events" (archive.org உரை)
  7 worked tables-இலிருந்து பொருத்திச் சரிபார்க்கப்பட்டவை (அத். 11 நேரு, 16, 47(D4), 71, 72, 73, 79 — 42 ஆண்டு-கலங்களில் 40 ✓, எல்லா வரிசையும் ✓, மகர/தனுசு/மீன
  அந்தர தசை உதாரணங்கள் ✓; `test-engine.mjs` golden). தொடக்கம் = லக்னம்/7 வலுவானது (கிரக எண்ணிக்கை → குரு/புதன்/அதிபதி சேர்க்கை-ராசி திருஷ்டி → அதிபதி உச்சம்/ஆட்சி →
  பாகை → லக்னம்); திசை = தொடக்க ராசியின் 9-ஆம் ராசி odd-footed → நேர்; வரிசை: சர = தொடர்ச்சி, ஸ்திர = 6-ஆம் (1,6,11,4,9,2,7,12,5,10,3,8 / மாறு 1,8,3,10,5,12,7,2,9,4,11,6),
  உபய = திரிகோணக் குழு (நேர் 1,5,9,10,2,6,7,11,3,4,8,12 / மாறு 1,9,5,4,12,8,7,3,11,10,6,2 — அத். 72 + நேரு தனுசு அந்தர தசையிலிருந்து); ஆண்டு = ராசி→அதிபதி எண்ணிக்கை−1
  (odd-footed நேர், even-footed மாறு), அதிபதி ராசியிலே 12, உச்சம் +1 / நீசம் −1 (அத். 71); விருச்சிகம்/கும்பம்: ஒரு அதிபதி ராசியில் → மற்றது, இருவரும் → 12, இல்லையேல்
  சேர்க்கை எண்ணிக்கை → பாகை; இரண்டாம் சுழற்சி 12−ஆண்டு; அந்தர தசை = 12 சம பகுதி, தசை அதிபதியின் ராசியிலிருந்து (அதிபதி தசை ராசியில் இருந்தால் அதிலிருந்தே) அதே வரிசை/திசை விதி.
  ⚠ விளக்க முடியாத கலங்கள்: நேரு சிம்மம் (நூல் 10, நாம் 9 — சூரியன் விருச்சிகம் 0.27°), அத். 79 விருச்சிகம் (நூல் 3 = கேது, நாம் 7 = செவ்வாய் — இரு அதிபதிகளும் தனியே;
  பாகை விதி செவ்வாயைத் தேர்கிறது), அத். 71 கன்னிக்குப் பின் நூலில் மீனம் (நாம் மேஷம் — அத். 16 நம் வரிசையை முழுமையாக உறுதிப்படுத்துகிறது). `/api/alt-dashas` → `narayana`; தசா tab
  "நாராயணம்" (நடப்பு தசையின் அந்தர தசைகள் கீழே).
- **கிரக அட்ச ரேகை + வேகம் + நிலைத்த நிலை (2026-12-01):** ஒவ்வொரு placement-இலும் `lat` (°, Swiss அல்லது fallback: சந்திரன் Meeus 47.B 60-term, கிரகங்கள் Kepler,
  சூரியன்/ராகு/கேது 0), `speed` (°/நாள்; fallback = 24 மணி வேறுபாடு), `isStationary`, `motion` ("நேர்"/"வக்ரம்"/"நிலைத்த நிலை"). நிலைத்த நிலை = |speed| <
  `STATIONARY_FRACTION` (0.1) × `MEAN_DAILY_MOTION` — பாரம்பரிய நூல் வரம்பு இல்லை; செயலியின் வரையறை (station-க்கு சில நாள் உள்ளே). `enrichPlacementsWithStates`-இல்
  இரு பாதைக்கும் (Swiss/fallback) ஒரே விதி. Swiss cross-check-இல் lat/speed சோதனை (அளந்த max: சந்திர lat 0.002°, கிரக lat ≤0.021°, புதன் speed 0.099°/நாள்).
  கிரக அட்டவணையில் "நி" குறி (`chart.stationaryShort`).
- `/api/muhurta-month` ஒவ்வொரு நாளுக்கும் civil தமிழ்த் தேதியும் தரும் (சங்கராந்தி அஸ்தமனத்துக்கு முன் = அன்றே
  மாதப் பிறப்பு). `calcTamilDate` பிறப்புக் கணத்துக்கானது — நாட்காட்டிக்கு அதைப் பயன்படுத்தாதே.
- JSON-இல் `null` → `Number(null) === 0` ஆகும்; விருப்ப எண் புலங்களை `typeof v === "number"` என்று சரிபார்.

## 📱 Play Store / AI கொள்கை விதிகள் (2026-11 — மீறாதே)
- **AI அறிவிப்பு:** ஆலோசனைப் பகுதி "AI உதவியாளர்; மனித ஜோதிடர் அல்ல" என்று வெளிப்படையாகச் சொல்ல வேண்டும் (Advisory பக்கம்,
  அரட்டையின் `data-ai-notice` பட்டை, உதவியாளர் அறிமுகம்). "நேரடி ஜோதிடர்" / மனிதர் போன்ற சொற்களைச் சேர்க்காதே.
- **AI உதவியாளர்கள் (personas):** ஆலோசனைப் பக்கத்தில் ஒவ்வொரு தேவைக்கும் ஒருவர் (`data-persona`); அட்டையில் "AI" குறி கட்டாயம்.
  மதிப்பீடு (நட்சத்திரம்), "online" குறி, நிமிடக் கட்டணம், மனிதப் பெயர்/பட்டம், உண்மை மனிதர் போன்ற புகைப்படம், தெய்வப் படம் —
  எதையும் சேர்க்காதே. இணைப்புகள்: Advisory அட்டை → அரட்டை; ஜாதகம் → பலன்கள் tab-இன் ஒவ்வொரு பகுதி → உரிய உதவியாளர்
  (`PERSONA_FOR_AREA`, `data-area-ask`; அரட்டையின் "பின்" அங்கேயே திரும்பும் — `chatFrom`). உதவியாளரின் key சேவையகத்துக்குச்
  செல்கிறது (`persona`): தலைப்பு தெளிவில்லாத கேள்விக்கு அதன் துறை, AI நடையில் அதன் தொனி. புதிய உதவியாளர் = `ask.js` `TOPICS`
  + `KEYWORDS`, `gemini.js` `PERSONA_STYLE`, `personas.js` மூன்றிலும் அதே key; மாதிரிக் கேள்விகள் அந்தத் துறையாகவே வகைப்பட வேண்டும்.
- **அரட்டைப் பதிலின் அடிப்படை:** `answerQuestion()` ஒவ்வொரு கேள்விக்கும் `computeConsultation(h, birth, category)` (compute.js) அழைத்து
  `buildAskAnswer`-க்கு ஆழ்ந்த கணிப்புகளைத் தருகிறது: பலன்கள் பக்கத்தின் `keyAreas` தீர்ப்பு, `eventTiming` (சாதக / கவனக் காலங்கள் —
  `timingLines()` வலுவான இரண்டை கால வரிசையில் சொல்லும்), செவ்வாய் தோஷம், கால சர்ப்பம், ஏழரைச் சனி, யோகங்கள். AI நடை இதையே
  மொழிநடையில் சொல்கிறது — தேதிகளை AI தானாக உருவாக்கக் கூடாது. அரட்டையில் ரத்தினம் சொல்வதில்லை (பரிகாரப் பகுதிக்குச் சுட்டும்);
  ஆரோக்கியத்தில் சதவீதம், நோய்ப் பெயர்த் தீர்ப்பு வேண்டாம். தலைப்புச் சொல் இல்லாத கேள்வி ("எப்போது?") = தொடர் கேள்வி → குவிந்த பதில்.
- **புகார் வசதி:** AI அல்லது தானியங்கி எழுதும் ஒவ்வொரு பதிலின் கீழும் `ReportLink` / `AiTextFooter` (→ `submitReport`, Firestore
  `reports`). புதிய AI உரை சேர்த்தால் இதையும் சேர்.
- **பாதுகாப்பு:** `/api/ask*` எல்லாம் `answerQuestion()` (index.js) வழியே: `screenQuestion` → engine → (AI) → `answerIsUnsafe` →
  `withSafetyNote`. AI-ஐ அழைக்கும் புதிய route = `safeAI()` + prompt-இல் `AI_GUARDRAILS`. ஆயுள்/மரணம், கருவின் பாலினம்,
  மருத்துவ முடிவு பற்றிக் கணிப்பு தரும் எதையும் சேர்க்காதே.
- **தனியுரிமை:** விளம்பரம், analytics SDK, இருப்பிட/தொடர்பு அனுமதி இல்லை. புதிய மூன்றாம் தரப்புச் சேவை அல்லது புதிய தரவுச்
  சேகரிப்பு சேர்த்தால் `public/privacy.html` + `docs/PLAY-STORE.md` (Data safety) இரண்டையும் புதுப்பி.
- **கணக்கு:** பெயரில்லா உள்நுழைவு தொடக்கத்தில்; ஏற்கனவே பயனர் இருந்தால் (Google இணைத்தவர்) மீண்டும் `signInAnonymously`
  அழைக்காதே (கணக்கை மாற்றிவிடும்). சேமித்த ஜாதகப் பட்டியல் `users/{uid}.profiles` (≤50) — App.jsx-இன் `cloudUidRef` ஒத்திசைவு.
  "என் தரவை நீக்கு" சாதனம் + Firestore + Auth மூன்றையும் நீக்கும்.
- **கட்டணம்:** Android app-இல் டிஜிட்டல் சேவைக்கு Google Play Billing மட்டும்; Razorpay-ஐ அப்படியே இயக்காதே.
- **Offline:** `/sw.js` app shell-ஐச் சேமிக்கும்; பக்கத் திறப்பு network-first (புதிய பதிப்பு உடனே). API அழைப்புகளை SW தொடாது.
  முகப்பு, நாட்காட்டி இணையம் இல்லாமல் இயங்க வேண்டும் — அவற்றில் கட்டாய API சார்பு சேர்க்காதே.
- **அளவு:** முகப்பு தவிர மற்ற திரைகள் `lazy()` (App.jsx மேல்); logo படங்கள் ≤760px webp. புதிய பெரிய படம்/நூலகம் சேர்க்கும் முன் யோசி.
- **Android பதிப்பு:** `android/app/build.gradle`-இல் `versionCode` ஒவ்வொரு Play பதிவேற்றத்துக்கும் +1. keystore repo-வில் வராது.

## 🚀 Deploy அமைப்பு (LIVE)
- **Repo:** `A1-ONLINE-TET/jothida-nipunar`
- **Working branch:** `claude/gifted-bell-30bulb`  ← Pages + Worker இதிலிருந்து auto-deploy
  - ⚠️ Pages **Production branch** = `claude/gifted-bell-30bulb` (Cloudflare → jothida-nipunar → Settings → Branch control). இதை மாற்றினால் push production-க்கு போகாது, preview மட்டுமே.
- **Website (Cloudflare Pages):** project **`jothida-nipunar`** → https://jothida-nipunar.pages.dev
  - Build: command `npm run build`, output `dist`
  - Env vars (Production): `VITE_API_URL`, `VITE_FIREBASE_API_KEY`,
    `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`
- **API (Cloudflare Worker):** `jothidarjothi` → https://jothidarjothi.1982chandramathan.workers.dev
  - Root directory `worker`, deploy command `npx wrangler deploy`
  - Runtime var `FIREBASE_PROJECT_ID = jothidar-d1c8c` (in `worker/wrangler.toml`)
  - AI provider: `AI_PROVIDER` var (`gemini` அல்லது `claude`) — தற்போது **gemini**.
    - Gemini: `GEMINI_API_KEY` secret (set ✅). Model var `GEMINI_MODEL` (default `gemini-flash-latest`).
    - Claude (alt): `ANTHROPIC_API_KEY` secret. key இல்லாவிட்டால் தானாக மற்றதற்கு fallback.
  - Premium ₹49 ஆழமான பதில்: `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` secrets (optional — இல்லாவிட்டால் /api/order 503).
  - கருத்து/புகார் → உரிமையாளரின் WhatsApp (விருப்பம்): `WHATSAPP_PHONE` + `CALLMEBOT_APIKEY` secrets (`docs/PLAY-STORE.md` 6அ). இல்லாவிட்டால் எதுவும்
    அனுப்பப்படாது. **உரிமையாளரின் எண்ணை நிரலிலோ, client-இலோ, பதிலிலோ ஒருபோதும் வைக்காதே** (`wa.me` இணைப்பும் கூடாது — எண் தெரிந்துவிடும்).
  - **Swiss Ephemeris — LIVE (2026-11-30):** `worker/wrangler.toml` `EPHEMERIS_MODE = "swiss"`. கிரக/லக்ன நிலைகள் Python backend-இலிருந்து
    (pyswisseph, Lahiri, mean node, whole-sign); வர்க்கம்/தசை/பலம்/யோகம் எல்லாம் அதன் மேல் in-Worker engine (`buildHoroscope` → `parseBackendResponse`).
    - Backend = **தனி repo** `A1-ONLINE-TET/jothida-api` (`app.py` = இந்த repo-வின் `horoscope_api.py`-இன் நகல் — ஒன்றை மாற்றினால் மற்றதையும்),
      branch `main` → Render service `jothida-api` (https://jothida-api.onrender.com, **paid Starter** — தூங்காது), push = auto-deploy (~40s).
      Render Environment: `INTERNAL_TOKEN` (fail-closed: இல்லாவிட்டால் start ஆகாது).
    - Worker secrets: `SWISS_BACKEND_URL` = https://jothida-api.onrender.com, `INTERNAL_TOKEN` = Render-இல் உள்ள **அதே** value.
      ஐந்து அயனாம்சமும் Swiss வழி (`fetchSwiss` → backend `ayanamsa=` → `SIDM_*`); `node=mean|true` param (API மட்டும், UI இல்லை —
      fallback engine எப்போதும் mean). backend அடையவில்லை / 401 → Worker தானாக in-Worker engine-க்கு
      fallback — app உடையாது, ஆனால் Swiss இல்லாமல் போகும்; அதை logs-இல் மட்டுமே கண்டுபிடிக்க முடியும் (கீழே).
    - keep-warm cron `*/10 * * * *` (`[triggers]` + `scheduled()` → backend `/`): free tier-க்காகச் சேர்த்தது; paid-இல் தேவையில்லை, தீங்கும் இல்லை.
    - **சரிபார்ப்பு:** Render → Logs-இல் `"GET /api/horoscope?..." 200 -` (401 = token mismatch); `/api/compute` பதிலில் `source: "swiss"`.
    - **கணக்குப் பதிவு (`calc`, 2026-12-01):** `/api/compute` பதிலில் `report`-உடன் `calc` (`buildCalcRecord`, compute.js) — source, positions
      {engine, Swiss version, ephemeris}, ayanamsa {key, பெயர், பிறப்பு நேர மதிப்பு, Swiss மதிப்பு}, node, house system, time {dob, time, IANA zone,
      offset, **jdUt**}, place, lagnaDeg, verification. **Developer-facing மட்டும்** — திரையில் prose-ஆகக் காட்டாதே (CLAUDE.md "விளக்கம் வேண்டாம்"
      விதி); support/debug + harness-க்கு. `jdUtOf`/`ayanamsaAt` (engine.js) 303 பிறப்புகளுக்கு Swiss `julday`-உடன் சோதிக்கப்படுகின்றன.
      ⚠ Render logs-இல் Python `print` வர `sys.stdout.reconfigure(line_buffering=True)` தேவை (app.py-இல் உள்ளது) — இல்லாவிட்டால் வரியே தெரியாது.
    - ⚠ **Worker-இன் Production branch = `claude/gifted-bell-30bulb`** (Cloudflare → jothidarjothi → Settings → Builds). `main`, `claude/sharp-pasteur-*`
      பழைய code (endpoints/CORS இல்லை). "Builds for non-production branches" ON இருந்தால் வேறு branch push-ஐயும் deploy செய்துவிடும் —
      2026-11-30 இப்படியே app உடைந்தது (x-access-code CORS, festivals/vratham 404). வேறு branch-இல் வேலை செய்தால் Worker build-ஐப் பார்.
  - CORS allow-list `ALLOWED_ORIGINS` in `worker/wrangler.toml` — புதிய domain சேர்த்தால் இங்கே சேர்.
  - Access gate: **இப்போது அணைக்கப்பட்டுள்ளது** (பொது வெளியீடு, உரிமையாளர் கோரிக்கை 2026-11) — `worker/wrangler.toml` `ACCESS_GATE = "off"` +
    `src/main.jsx` `ACCESS_GATE_ON = false`. Cloudflare-இல் `ACCESS_CODE` / `VITE_REQUIRE_ACCESS` இருந்தாலும் கேட்கப்படாது. மீண்டும் மூட
    இரண்டையும் மாற்று. KV (`RL`) அமைக்கப்படாததால் rate limit நினைவக அளவில் மட்டும் (`ratelimit.js` `memLimit`) — AI செலவைக் கட்டுப்படுத்த KV சேர்.
    வரம்புகள் (`index.js`): பொது 600/பயனர்/மணி, 3000/IP/மணி, AI 40/பயனர்/மணி. ⚠ IP வரம்பைக் குறைக்காதே — கைபேசி இணையத்தில் பலர் ஒரே IP
    (CGNAT); 2026-11-இல் 120/IP என்று வைத்தபோது சோதனையிலேயே எல்லா அழைப்புகளும் 429 ஆயின.
- **Firebase:** project `jothidar-d1c8c` — Auth (Anonymous auto sign-in), Firestore (default-deny rules).

### ⚙️ Auto-deploy
`claude/gifted-bell-30bulb` branch-க்கு **push** செய்தால் — Cloudflare தானாகவே
Pages + Worker இரண்டையும் மீண்டும் build+deploy செய்யும் (~2 நிமிடம்). தனி வேலை இல்லை.

## 🧪 Commands
- `npm install` — dependencies (root: client; `worker/`: wrangler)
- `npm run build` — client build (deploy முன் இதை pass செய்ய வேண்டும்)
- `npm test` (2026-12-01 நிலை) — 59 precision + **259 engine golden** (வர்க்க விதிகள் D2–D60, அஷ்டகவர்க்க சோதனை, காலசக்கரம், வினாடி/அட்ச ரேகை/நிலைத்த நிலை/உணர்திறன் scan உட்பட)
  + 1080 ephemeris (astronomy-engine ref) + **27876 Swiss cross-checks** (`test-swiss-cross.mjs`: 303 பிறப்பு × கிரக/லக்ன/ராசி/நட்சத்திரம்/பாதம்/திதி/வக்ரம்/5 அயனாம்சம்/jdUt/அட்ச ரேகை/வேகம்/MC/ஸ்ரீபதி-பிளாசிடஸ் cusps)
  + **294 integrated-report** (`test-integrated.mjs`, உறவு வரைபடம், நேரத் திருத்தம், Mode 2 காலம் + overview உட்பட) + **388 life-area** (`test-life-areas.mjs`) + 144 பண்டிகை + 2121 விரதம் + 104 பாதுகாப்பு + 8840 பெயர் + 12 அறிவிப்பு + 5599 மொழி.
  engine.js / worker compute / festivals / vratham / safety / i18n எதை மாற்றினாலும் இதை ஓட்டு; green இல்லாமல் push இல்லை.
- `python3 scripts/gen-swiss-ref.py` — Swiss fixture மீண்டும் உருவாக்க (pyswisseph==2.10.3.2 தேவை; seeded → ஒரே வெளியீடு). fixture-இல் ஒவ்வொரு உடலுக்கும் `<key>Speed`, `<key>Lat` (2026-12-01). வானியல்/அயனாம்ச
  மாற்றத்துக்குப் பிறகு regenerate செய்யத் தேவையில்லை — fixture = Swiss உண்மை; engine-ஐத்தான் அதற்குப் பொருத்த வேண்டும்.
- Worker bundle check: `cd worker && npx wrangler deploy --dry-run`

## 🔭 Engine துல்லியம் & நேரம் (2026-11 audit)
- **கிரக நிலை:** `generateHoroscope` — சூரியன் (Meeus + `SUN_FIX` கிரக/சந்திர perturbation தொடர்: பிழை ≤2″), சந்திரன் (Meeus 59-term),
  5 கிரகங்கள் (JPL Kepler elements + J2000→நாளின் equinox **precession** + light-time + வியாழன்/சனி perturbation திருத்தம்), ΔT (TT).
  தனிப்பட்ட ephemeris-உடன் ஒப்பீடு `scripts/test-ephemeris.mjs` (fixture `scripts/fixtures/ephemeris-ref.json`): சூரியன் ≤0.001°,
  சந்திரன் ≤0.002°, ராகு (சராசரி) ≤0.001°, கிரகங்கள் ≤0.04°, லக்னம் ≤0.001°. வானியல் பகுதியை மாற்றினால் இந்தச் சோதனை கட்டாயம்.
- **லாஹிரி அயனாம்சம்:** அதிகாரபூர்வ வரையறை (Indian Astronomical Ephemeris / Swiss Ephemeris: 21.03.1956-இல் true 23°15′00.658″ →
  J2000-இல் mean 23.857056° + IAU precession). ⚠ Drik Panchang 24″ அதிகமான மதிப்பைப் பயன்படுத்துகிறது (18.05.2025: 24.218311° vs
  நமது 24.211547°) — அதனால் மெதுவான புள்ளிகளின் ராசி மாற்ற **நேரம்** வேறுபடும் (ராகு ~3 மணி, சூரிய சங்கராந்தி ~10 நிமிடம், சந்திரன்
  ~45 விநாடி); தேதிகள் பொருந்தும். இது பிழை அல்ல; Drik-உடன் நேரத்தை ஒப்பிடும்போது நினைவில் கொள்.
- **அயனாம்சம் (5 முறை, 2026-12-01):** `AYANAMSA_SYSTEMS` = lahiri · kp · raman · fagan_bradley · yukteshwar. Swiss Ephemeris-இன் வரையறைப்படி
  மற்ற நான்கும் = Lahiri + நிலையான offset (1900–2100-இல் 1e-6°-க்கு மாறாது): kp −0.096852°, raman −1.446301°, fagan_bradley +0.883208°,
  yukteshwar −1.378289°. பழைய kp (14″ குறைவு), raman (3′ அதிகம் — எல்லைக்கு அருகில் கிரகம் மாறும்) திருத்தப்பட்டன. ஐந்தும்
  `scripts/test-swiss-cross.mjs`-இல் 303 பிறப்புகளுக்கு Swiss-உடன் ≤0.0005° என்று சோதிக்கப்படுகின்றன. Worker allow-list `AYANAMSAS`,
  backend `AYANAMSA_MODES`, engine keys — மூன்றும் ஒன்றாக இருக்க வேண்டும்; புதிய முறை = மூன்றிலும் + generator-இல் `AY_MODES`.
- **Swiss cross-check (`npm test`-இல்):** `scripts/gen-swiss-ref.py` (pyswisseph, seed) → `scripts/fixtures/swiss-ref.json` (303 பிறப்புகள்) →
  `scripts/test-swiss-cross.mjs`: கிரக/லக்ன தீர்க்காம்சம், ராசி/நட்சத்திரம்/பாதம்/திதி, வக்ர நிலை, 5 அயனாம்சம். அளந்த max பிழை (2026-12-01):
  சூரியன் 0.002, சந்திரன் 0.012 (2080+ 0.019), செவ்வாய் 0.051, புதன் 0.014, குரு 0.011, சுக்கிரன் 0.021, சனி 0.007, ராகு 0.000, லக்னம் 0.005°.
  ⚠ Swiss-இல் sidereal = `FLG_SIDEREAL` (அல்லது `houses_ex`) — `calc_ut` (true equinox) − `get_ayanamsa_ut` (mean) என்று கழித்தால்
  ±17″ nutation மிஞ்சும் (backend-இல் இப்படி இருந்தது; சரிசெய்யப்பட்டது). எந்த engine/backend வானியல் மாற்றத்துக்கும் இந்தச் சோதனை கட்டாயம்.
- **ராகு/கேது:** `NODE_TYPE = "mean"` (engine.js) — திருக்கணிதப் பஞ்சாங்க மரபு; வெளியிடப்படும் பெயர்ச்சித் தேதிகளுடன் பொருந்தும்.
  `"true"` என மாற்றினால் osculating node (±1.8° வேறுபாடு, பெயர்ச்சி ~10 நாள் முன்/பின்).
- **நேர மண்டலம்:** engine-இல் module நிலை `_tz` (default IST 5.5). Worker-இன் ஒவ்வொரு compute function-உம் தொடக்கத்தில்
  `useZone(birth)` அழைக்கும் (birth.tzOffset — `normalizeBirth` Intl வழி கணக்கிடும்: வெளிநாட்டுப் பிறப்புக்கு client அனுப்பும்
  IANA பெயர் `tz`; இந்தியாவுக்கு `Asia/Kolkata` → 1942–45 போர்க்கால +6:30 தானாக). புதிய compute function சேர்த்தால்
  `useZone` மறக்காதே; `await`-ஐத் தாண்டி அந்த நிலையை நம்பாதே.
- **"இப்போது":** server (Workers) UTC-இல் ஓடும் — engine/worker-இல் `new Date()` பயன்படுத்தாதே, **`civilNow()`** பயன்படுத்து
  (இல்லையேல் IST 05:30 வரை நேற்றைய தேதி). Server அனுப்பும் Date-கள் wall-clock; client `reviveDates()` அவற்றை
  wall-clock ஆகவே மீட்கும்.
- **விதி அட்டவணைகள்** (அஷ்டகவர்க்கம், பொருத்தம், வர்க்கங்கள், தசை, கோசார வேதை) classical அட்டவணையுடன் சரிபார்க்கப்பட்டவை.
- **அஷ்டகவர்க்க சோதனை (2026-12-01):** `calcAshtakavarga` → பழைய `bav/sav/savAvg/totals` மாறாமல், கூடுதலாக `givers` (யார் பிந்து தந்தார்),
  `trikona` (திரிகோண சோதனை), `sodhita` (ஏகாதிபத்திய சோதனை, பராசர அத். 67 — நான்கு கிளைகளும் engine comment-இல்), `sodhitaSav`,
  `sodhyaPinda` {rasi, graha, total}. Pure helpers `trikonaSodhana / ekadhipatyaSodhana / sodhyaPindaOf / kakshyaOf / kakshyaBindu`
  (கையால் கணக்கிட்ட cases + 1981 golden, `test-engine.mjs`). "ஆழம்" → அஷ்டகவர்க்கப் பக்கம் சோதனைக்குப் பின் SAV + சோத்ய பிண்டம் காட்டும்
  (`deep.av.*` i18n). கோசார பலனுக்கு raw bindu + கக்ஷ்யா (`calcNakshatraBhavaLinks`); சோதித்த மதிப்புகள் ஆயுள்/பலன் மதிப்பீட்டுக்கு.
  ரத்தினப் பரிந்துரை `worker/src/remedy.js`-இல் மட்டும் — வேறெங்கும் "அணியுங்கள்" என்று சேர்க்காதே.

## ⚠️ Gotchas
- Worker JSON-ல் Date → ISO string ஆகும்; `api.js`-ன் `reviveDates()` client-ல்
  மீண்டும் Date ஆக்குகிறது. புதிய endpoint சேர்த்தால் இதை நினைவில் கொள்.
- Free Cloudflare plan: `wrangler.toml`-ல் `[limits] cpu_ms` வைக்கக் கூடாது.
- Worker `worker/` folder-ல் — Cloudflare build-ல் Root directory `worker` இருக்க வேண்டும்.
- Full architecture + deploy guide: `docs/SECURITY-DEPLOY.md`.
