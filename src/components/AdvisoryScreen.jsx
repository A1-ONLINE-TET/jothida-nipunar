import { MessageCircleQuestionMark, ChevronRight, UsersRound } from "lucide-react";

import "./home.css";
import BottomNav from "./BottomNav.jsx";
import { NEEDS } from "./needs.js";
import { useLang } from "../i18n/index.js";

// ஆலோசனை (2026-12-02 — உரிமையாளர்: "ஆலோசனைப் பகுதியும் முகப்பும் இரட்டை இடங்களில்"): தேவை ஓடுகள் இப்போது இங்கே மட்டும் —
// முழு வாழ்க்கைப் பலன் + 14 வாழ்க்கைத் தேவைகள் (needs.js `kind:"life"`; கருவித் தேவைகள் — முகூர்த்தம்/பொருத்தம்/தசை — அவற்றின்
// சொந்த இடத்தில்) + "உங்கள் சொந்தக் கேள்வி" (பொது உதவியாளருடன் அரட்டை). உதவியாளர்கள் (personas.js) திரையில் அட்டையாக இல்லை —
// ஒவ்வொரு தேவையும் அதற்குரிய உதவியாளரிடம் தானாகச் செல்லும் (`openNeed`). "AI" குறி/அறிவிப்பு இந்தப் பக்கத்தில் இல்லை (உரிமையாளர் 2026-12-02) —
// AI அறிவிப்பு அரட்டையின் கீழ் (`chat.aiNotice`) + AI உரையின் கீழ் (`AiTextFooter`) மட்டும்.
export default function AdvisoryScreen({ onPick = () => {}, onNav = () => {} }) {
  const { t } = useLang();
  const life = NEEDS.filter((n) => n.kind === "life");
  return (
    <main className="app-shell">
      <header className="topbar topbar-center">
        <span className="brand brand-logo">
          <img src="/logo/sathya-astro.webp" alt="தமிழ் நண்பன் அஸ்ட்ரோ" width="328" height="328" style={{ maxWidth: 88, height: "auto" }} />
        </span>
      </header>

      <div className="adv-head">
        <h1>{t("adv.title")}</h1>
        <p>{t("adv.pick")}</p>
      </div>

      <section className="adv-body" aria-label={t("adv.title")}>
        <button className="need-card need-full" data-adv-need="full" onClick={() => onNav("fullreading")}>
          <img className="need-art" src="/needs/fullreading.webp" alt="" width="320" height="320" decoding="async" />
          <span className="need-copy"><b>{t("need.full")}</b><small>{t("need.fullSub")}</small></span>
          <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <div className="needs-grid">
          {life.map((n) => (
            <button className={`need-card ${n.theme}`} key={n.key} data-adv-need={n.key} onClick={() => onNav(`need:${n.key}`)}>
              <img className="need-art" src={`/needs/${n.key}.webp`} alt="" width="320" height="320" loading="lazy" decoding="async" />
              <span className="need-title">{t(`need.${n.key}`)}</span>
            </button>
          ))}
        </div>
        {/* மனித ஜோதிடர் பாலம் (2026-12-05) — AI உதவியாளரிலிருந்து தனி அடையாளம்: உண்மையான ஜோதிடர்கள், நிமிடக் கட்டணம் */}
        <button className="need-card need-ask need-human" data-adv-human onClick={() => onNav("bridge")}>
          <span className="need-icon"><UsersRound size={22} strokeWidth={1.9} /></span>
          <span className="need-copy"><b>{t("br.advTitle")}</b><small>{t("br.advSub")}</small></span>
          <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <button className="need-card need-ask" data-adv-ask onClick={() => onPick("general")}>
          <span className="need-icon"><MessageCircleQuestionMark size={22} strokeWidth={1.9} /></span>
          <span className="need-copy"><b>{t("adv.ask")}</b><small>{t("adv.askSub")}</small></span>
          <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </section>

      <div style={{ flex: "1 1 auto" }} />
      <BottomNav active="advisory" onNav={onNav} />
    </main>
  );
}
