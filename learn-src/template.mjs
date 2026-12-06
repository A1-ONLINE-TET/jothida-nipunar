// ஜோதிடம் கற்போம் — பக்க வார்ப்பு (முதல் பக்கம் + பாடப் பக்கம்).
import { P_COLOR, EL_COLOR, EL_INK, PLANETS } from "./diagrams.mjs";

export const SITE = "https://www.sathyaastro.com";
export const COURSE = "ஜோதிடம் கற்போம்";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const strip = (html) => String(html).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

function head({ title, desc, url, jsonld, image = "cover" }) {
  return `<!DOCTYPE html>
<html lang="ta">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${SITE}/learn/img/${image}.webp" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="600" />
<meta name="twitter:card" content="summary_large_image" />
<meta property="og:locale" content="ta_IN" />
<meta name="theme-color" content="#f07a1f" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/learn/learn.css?v=__V__" />
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>`;
}

function topbar(back) {
  return `<header class="top">
  <a class="top-logo" href="/" aria-label="செயலிக்குச் செல்ல"><img src="/logo/sathya-astro.webp" alt="தமிழ் நண்பன் அஸ்ட்ரோ" width="98" height="40" /></a>
  <a class="top-course" href="/learn/">${COURSE}</a>
  ${back ? `<a class="top-btn" href="/learn/">பாடங்கள்</a>` : `<a class="top-btn" href="/">செயலி</a>`}
</header>`;
}

const footer = `<footer class="foot">
  <p>ஜோதிட நிபுணர் — இலவசப் பாடத்திட்டம். பாடங்கள் எங்கள் சொந்த நடையில், பாரம்பரிய நூல்களின் அடிப்படையில் எழுதப்பட்டவை.</p>
  <p><a href="/">செயலியைத் திற</a> · <a href="/learn/">எல்லாப் பாடங்களும்</a> · <a href="/privacy.html">தனியுரிமை</a></p>
</footer>`;

// ── முதல் பக்கம் — பாடத்திட்டம் ─────────────────────────────────────────
export function indexPage(lessons, stages) {
  const url = `${SITE}/learn/`;
  const title = `${COURSE} — இலவச ஜோதிடப் பாடத்திட்டம் | ஜோதிட நிபுணர்`;
  const desc = "ஜோதிடத்தை அடிப்படையிலிருந்து படிப்படியாக, வரைபடங்களுடன் தமிழில் கற்றுக்கொள்ளுங்கள்: ராசி, கிரகம், நட்சத்திரம், பாவம், பார்வை, பஞ்சாங்கம், தசை, கோசாரம், யோகம், பலன் சொல்லும் முறை.";
  const stageHtml = stages.map((st, si) => {
    const items = lessons.filter((l) => l.stage === si).map((l) => `
      <a class="ls" href="/learn/${l.slug}" data-learn-lesson="${l.slug}">
        <span class="ls-n">${l.n}</span>
        <span class="ls-b">
          <span class="ls-t">${l.title}</span>
          <span class="ls-s">${l.short}</span>
          <span class="ls-w"><b>ஏன் தேவை:</b> ${l.whyShort}</span>
        </span>
        <span class="ls-done" aria-label="முடிந்தது"></span>
      </a>`).join("");
    return `<section class="stage">
      <h2 class="stage-h"><span>நிலை ${si + 1}</span>${st.title}</h2>
      <p class="stage-d">${st.desc}</p>
      <div class="ls-list">${items}</div>
    </section>`;
  }).join("");
  const jsonld = {
    "@context": "https://schema.org", "@type": "Course", name: COURSE, description: desc, inLanguage: "ta",
    isAccessibleForFree: true, provider: { "@type": "Organization", name: "ஜோதிட நிபுணர்", url: SITE },
    hasPart: lessons.map((l) => ({ "@type": "LearningResource", name: l.title, url: `${SITE}/learn/${l.slug}` })),
  };
  return `${head({ title, desc, url, jsonld })}
<body class="learn idx">
${topbar(false)}
<main class="wrap">
  <figure class="hero-img"><img src="/learn/img/cover.webp" width="1200" height="600" alt="ஆசிரியரும் மாணவரும் கோயில் முற்றத்தில் ராசிச் சக்கரத்தைப் பார்க்கும் காட்சி" fetchpriority="high" /></figure>
  <section class="hero">
    <p class="hero-k">இலவசப் பாடத்திட்டம் · ${lessons.length} பாடங்கள்</p>
    <h1>${COURSE}</h1>
    <p class="hero-s">ஜாதகம் பார்ப்பதற்குத் தேவையான ஒவ்வொரு அடிப்படையையும் — எது தேவை, ஏன் தேவை என்ற விளக்கத்துடன் — வரைபடங்களோடு எளிய தமிழில் படிப்படியாகக் கற்போம்.</p>
    <div class="prog" data-learn-progress><div class="prog-bar"><i></i></div><span class="prog-t">இன்னும் தொடங்கவில்லை</span></div>
    <a class="btn" href="/learn/${lessons[0].slug}" data-learn-start>முதல் பாடத்திலிருந்து தொடங்கு</a>
  </section>

  <section class="howto">
    <h2>ஜாதகம் பார்க்க என்னென்ன தேவை?</h2>
    <p>ஒரு ஜாதகம் என்பது பிறந்த நேரத்தில் வானம் எப்படி இருந்தது என்ற படம். அதைப் படிக்க ஐந்து விஷயங்கள் தெரிய வேண்டும்:</p>
    <ol class="ol">
      <li><b>இடம் (ராசிகள், நட்சத்திரங்கள்)</b> — வானம் 12 ராசிகளாகவும் 27 நட்சத்திரங்களாகவும் பிரிக்கப்பட்டுள்ளது. ஒவ்வொரு கிரகமும் எங்கே நிற்கிறது என்று சொல்ல இது தேவை.</li>
      <li><b>பாத்திரங்கள் (ஒன்பது கிரகங்கள்)</b> — வாழ்க்கையின் ஒவ்வொரு பகுதியையும் ஒரு கிரகம் குறிக்கிறது. யார் என்ன தருவார் என்று அறிய இது தேவை.</li>
      <li><b>மேடை (12 பாவங்கள்)</b> — லக்னத்திலிருந்து எண்ணும் 12 வீடுகள் வாழ்க்கையின் 12 துறைகள். பலன் எந்தத் துறையில் வரும் என்று அறிய இது தேவை.</li>
      <li><b>பலம் (நிலை, நட்பு, பார்வை)</b> — ஒரே கிரகம் ஒருவருக்கு நன்மையும் மற்றொருவருக்குத் தாமதமும் தருவது இதனால். பலன் அளவை அறிய இது தேவை.</li>
      <li><b>காலம் (தசை, கோசாரம்)</b> — ஜாதகத்தில் உள்ள பலன் எப்போது நடக்கும் என்று சொல்ல இது தேவை.</li>
    </ol>
    <p>இந்தப் பாடத்திட்டம் அதே வரிசையில் செல்கிறது. ஒவ்வொரு பாடத்தின் முடிவிலும் ஐந்து கேள்விச் சிறு தேர்வு உண்டு; நான்கு சரியெனில் அந்தப் பாடம் முடிந்ததாகக் குறிக்கப்படும் (உங்கள் கைபேசியிலேயே சேமிப்பு — உள்நுழைவு தேவையில்லை).</p>
  </section>

  <section class="howto inout" data-learn-inout>
    <h2>இந்த நூலில் என்ன இருக்கிறது, என்ன இல்லை?</h2>
    <div class="io-grid">
      <div class="io-in">
        <h3>உள்ளே</h3>
        <ul>
          <li>ராசி, நட்சத்திரம், கிரகம், 12 வீடுகள் — அடிப்படை முழுவதும்</li>
          <li>ஜாதகம் எப்படிக் கணிக்கப்படுகிறது; தசை, கோசாரம்</li>
          <li>யோகம், தோஷம், வர்க்கம், அஷ்டகவர்க்கம், ஷட்பலம்</li>
          <li>ஜைமினி, கிருஷ்ணமூர்த்தி முறைகளின் அறிமுகம்</li>
          <li>திருமணம், கல்வி, தொழில், செல்வம், பொருத்தம், முகூர்த்தம், பிரச்னம், பரிகாரம்</li>
        </ul>
      </div>
      <div class="io-out">
        <h3>வேண்டுமென்றே இல்லை</h3>
        <ul>
          <li><b>ஆயுள், மரணக் கணிப்பு</b> — யாருக்கும் பயன் தராது, அச்சத்தை மட்டும் தரும்</li>
          <li><b>நோய்த் தீர்ப்பு, கருவின் பாலினம்</b> — மருத்துவரின் வேலை</li>
          <li><b>ரத்தினம் அணியப் பரிந்துரை, பரிகார விற்பனை</b> — பாடம் 28-இல் எச்சரிக்கை மட்டும்</li>
          <li><b>எண் கணிதம், வாஸ்து, சாமுத்ரிகம்</b> — இவை ஜாதகக் கணிப்பிலிருந்து வேறு துறைகள்</li>
        </ul>
      </div>
    </div>
    <p class="io-note">இது படிக்கத் தொடங்குவதற்கான முழுமையான அடித்தளம். ஒவ்வொரு ஜாதகத்தையும் சரியாகப் படிக்க அனுபவம் வேண்டும்; அதற்கான பயிற்சி ஜாதகங்களும் ஒவ்வொரு துறைக்கும் தனி நூல்களும் வரும் சுற்றுகளில் சேர்க்கப்படும்.</p>
  </section>

  <section class="howto legend" data-learn-legend>
    <h2>படங்களில் நிறங்கள் என்ன சொல்கின்றன?</h2>
    <p>எல்லாப் பாடங்களிலும் ஒரே நிறம் ஒரே பொருளைக் குறிக்கும்; நிறம் மட்டுமின்றி எழுத்தும் இருக்கும் — அதனால் நிறம் தெரியாதவர்களும் படிக்கலாம்.</p>
    <h3>கிரகங்கள்</h3>
    <div class="lg-row">${PLANETS.map((p) => `<span class="lg-chip" style="border-color:${P_COLOR[p]};color:${P_COLOR[p]}"><i style="background:${P_COLOR[p]}"></i>${p}</span>`).join("")}</div>
    <h3>நான்கு தத்துவங்கள் (ராசிகளின் பின்னணி)</h3>
    <div class="lg-row">${["நெருப்பு", "நிலம்", "காற்று", "நீர்"].map((n, i) => `<span class="lg-chip" style="background:${EL_COLOR[i]};border-color:${EL_INK[i]};color:${EL_INK[i]}">${n}</span>`).join("")}</div>
    <h3>நிலைகள்</h3>
    <div class="lg-row">
      <span class="lg-chip" style="background:#eaf5ef;border-color:#2e7d5b;color:#2e7d5b">சாதகம்</span>
      <span class="lg-chip" style="background:#fbeeed;border-color:#c0564f;color:#c0564f">கவனம் தேவை</span>
      <span class="lg-chip" style="background:#f8f3e6;border-color:#9a7a2a;color:#7d6a3f">நடுநிலை</span>
    </div>
    <p>கட்டத்தில் லக்னம் = ராசிக் கட்டத்தின் மூலையில் சாய்ந்த கோடும் "லக்னம்" என்ற எழுத்தும்.</p>
  </section>

  <section class="howto mindset" data-learn-mindset>
    <h2>கற்கத் தொடங்கும் முன் — மனநிலை</h2>
    <p>ஜோதிடம் கணக்கு மட்டுமல்ல; மனிதரோடு பேசும் கலையும் கூட. அதனால் ஒவ்வொரு பாடத்தின் இறுதியிலும் "மனமும் ஜோதிடமும்" என்ற சிறு பெட்டி உண்டு; நிலை 8-இல் அதற்கான தனிப் பாடங்கள் உள்ளன. தொடங்கும் முன் இந்த ஐந்தை நினைவில் வையுங்கள்:</p>
    <ol class="ol">
      <li><b>கணக்கும் வாசிப்பும் வேறு.</b> கிரக நிலை சரிபார்க்கக்கூடியது; பலன் சொல்வது மரபு சார்ந்த வாசிப்பு (<a href="/learn/29-unmai-nilai">பாடம் 29</a>).</li>
      <li><b>பொருந்துவது போலத் தோன்றுவது எல்லாம் பொருத்தம் அல்ல.</b> நம் மனம் நம்மை ஏமாற்றும் வழிகளை அறிந்துகொள்ளுங்கள் (<a href="/learn/30-emattrum-vazhigal">பாடம் 30</a>).</li>
      <li><b>கேட்பவர் ஒரு மனிதர்.</b> அவர் கவலையையும் கேள்வியையும் முதலில் கேளுங்கள்; பிறகு ஜாதகம் (<a href="/learn/31-ketpavarin-manam">பாடம் 31</a>).</li>
      <li><b>உண்மையும் கனிவும் ஒன்றாகப் போகும்.</b> கடுஞ்சொல் இல்லாமலே நேர்மையாகச் சொல்லலாம் (<a href="/learn/32-sollum-kalai">பாடம் 32</a>).</li>
      <li><b>எல்லை உண்டு.</b> ஆயுள், மருத்துவம், கருவின் பாலினம் ஜோதிடரின் வேலை அல்ல; நெருக்கடியில் இருப்பவருக்கு உரிய உதவி எண்களை அறிந்திருங்கள் (<a href="/learn/33-alosagar-neri">பாடம் 33</a>).</li>
    </ol>
    <p>உங்கள் சொந்த கற்றல் பயணத்துக்கு: <a href="/learn/35-karpavarin-payanam">பாடம் 35</a> — 16 வாரப் பயிற்சித் திட்டம்.</p>
  </section>

  ${stageHtml}
</main>
${footer}
<script src="/learn/learn.js?v=__V__" defer></script>
</body>
</html>
`;
}

// ── பாடப் பக்கம் ──────────────────────────────────────────────────────
export function lessonPage(l, prev, next, total) {
  const url = `${SITE}/learn/${l.slug}`;
  const title = `${l.n}. ${l.title} — ${COURSE} | ஜோதிட நிபுணர்`;
  const desc = strip(l.short + " " + l.whyShort).slice(0, 300);
  const quiz = l.quiz.map((q, qi) => `
    <fieldset class="qz-q" data-q="${qi}">
      <legend><span>${qi + 1}</span>${q.q}</legend>
      ${q.opts.map((o, oi) => `<label class="qz-o"><input type="radio" name="q${qi}" value="${oi}" /><span>${o}</span></label>`).join("")}
      <p class="qz-why" hidden>${q.why}</p>
    </fieldset>`).join("");
  const answers = l.quiz.map((q) => q.a);
  const jsonld = {
    "@context": "https://schema.org", "@type": "LearningResource", name: l.title, description: desc, inLanguage: "ta",
    isAccessibleForFree: true, learningResourceType: "பாடம்", position: l.n,
    isPartOf: { "@type": "Course", name: COURSE, url: `${SITE}/learn/` },
  };
  return `${head({ title, desc, url, jsonld, image: l.slug.slice(0, 2) })}
<body class="learn lesson" data-slug="${l.slug}">
${topbar(true)}
<main class="wrap">
  <nav class="crumb" aria-label="வழி"><a href="/learn/">பாடங்கள்</a> › <span>பாடம் ${l.n}</span></nav>
  <figure class="hero-img"><img src="/learn/img/${l.slug.slice(0, 2)}.webp" width="1200" height="600" alt="${esc(l.title)} — பாடப் படம்" fetchpriority="high" /></figure>
  <section class="hero l">
    <p class="hero-k">பாடம் ${l.n} / ${total} · சுமார் ${l.minutes} நிமிடம்</p>
    <h1>${l.title}</h1>
    <p class="hero-s">${l.short}</p>
  </section>

  <section class="why" data-learn-why>
    <h2>ஜாதகம் பார்க்க இது ஏன் தேவை?</h2>
    ${l.why}
  </section>

  <section class="goals">
    <h2>இந்தப் பாடத்தில் கற்பவை</h2>
    <ul class="ul">${l.learn.map((x) => `<li>${x}</li>`).join("")}</ul>
  </section>

  <article class="body">
    ${l.body}
  </article>

  ${l.mind ? `<section class="mind" data-learn-mind>
    <h2>மனமும் ஜோதிடமும்</h2>
    ${l.mind}
  </section>` : ""}

  <section class="recap">
    <h2>சுருக்கம்</h2>
    <ul class="ul">${l.recap.map((x) => `<li>${x}</li>`).join("")}</ul>
  </section>

  ${l.app ? `<a class="app-cta" href="${l.app.href}"><b>${l.app.title}</b><span>${l.app.text}</span></a>` : ""}

  <section class="quiz" data-learn-quiz>
    <h2>சிறு தேர்வு</h2>
    <p class="qz-intro">ஐந்தில் நான்கு சரியெனில் இந்தப் பாடம் முடிந்ததாகக் குறிக்கப்படும்.</p>
    <form class="qz" data-answers='${JSON.stringify(answers)}'>
      ${quiz}
      <button type="submit" class="btn">விடைகளைச் சரிபார்</button>
      <p class="qz-res" role="status" aria-live="polite"></p>
    </form>
  </section>

  <nav class="pn" aria-label="பாட வழி">
    ${prev ? `<a class="pn-a" href="/learn/${prev.slug}"><small>முந்தைய பாடம்</small><b>${prev.n}. ${prev.title}</b></a>` : `<a class="pn-a" href="/learn/"><small>திரும்ப</small><b>பாடத்திட்டம்</b></a>`}
    ${next ? `<a class="pn-a nx" href="/learn/${next.slug}" data-learn-next><small>அடுத்த பாடம்</small><b>${next.n}. ${next.title}</b></a>` : `<a class="pn-a nx" href="/learn/"><small>நிறைவு</small><b>பாடத்திட்டத்துக்குத் திரும்பு</b></a>`}
  </nav>
</main>
${footer}
<script src="/learn/learn.js?v=__V__" defer></script>
</body>
</html>
`;
}
