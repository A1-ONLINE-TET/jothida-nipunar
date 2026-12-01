import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import "./chat.css";
import { ReportLink } from "./ReportBox.jsx";
import { localizePersona } from "./personas.js";
import { useLang } from "../i18n/index.js";

// Astrologer message that reveals itself character-by-character (typewriter).
function TypingText({ text, onDone }) {
  // Coerce to a string always — if an answer ever comes back as a non-string
  // (object/number/undefined), `.slice`/`.length` would throw and blank the
  // whole app. Guarding here keeps the chat resilient to any response shape.
  const safe = typeof text === "string" ? text : (text == null ? "" : String(text));
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    let i = 0;
    const id = setInterval(() => {
      i += 2;
      setN(i);
      if (i >= safe.length) { clearInterval(id); onDone && onDone(); }
    }, 18);
    return () => clearInterval(id);
  }, [safe]);
  const shown = safe.slice(0, n);
  return (
    <span style={{ whiteSpace: "pre-wrap" }}>
      {shown}
      {n < safe.length && <span className="jn-caret">▋</span>}
    </span>
  );
}


// Answers must be plain strings before they become a message — a non-string
// (object/number) would throw when rendered as a React child or sliced by the
// typewriter, blanking the whole app. Coerce defensively at the boundary.
function asText(v, fallback) {
  if (typeof v === "string" && v.trim()) return v;
  if (v == null) return fallback;
  if (typeof v === "object") return fallback;
  const s = String(v);
  return s.trim() ? s : fallback;
}

// persona = src/components/personas.js-இன் ஓர் உதவியாளர் (பெயர், படம், அறிமுகம், மாதிரிக் கேள்விகள்).
// அதன் key தொடக்கத் தலைப்பாகச் சேவையகத்துக்குச் செல்கிறது — தெளிவான தலைப்பு இல்லாத கேள்வி
// ("எப்போது?") அந்த உதவியாளரின் துறையிலேயே பதிலளிக்கப்படும்.
// needTitle (2026-12-01): "தேவைப் பலன்" முறை — தலைப்பு = தேவையின் பெயர்; முதல் கேள்வி தானாக அனுப்பப்பட்டு
// (கேள்வி பயனருக்குக் காட்டப்படாது) முழுக் கணக்கின் பலன் மொழிநடையில் வரும்; பின் தொடர் கேள்வி கேட்கலாம்.
// பதில் எப்போதும் மொழிநடை (askAI); அது கிடைக்காவிட்டால் கணக்கின் பதில் (ask). இயக்கு/அணை தேர்வு இல்லை.
export default function ChatScreen({ ask, askAI, askPremium, onBack, onReport, persona: personaRaw, personName, initialQuestion = "", premiumLabel = "விரிவான பதில்", needTitle = "" }) {
  const { t, lang } = useLang();
  const persona = localizePersona(personaRaw, lang);
  const needMode = !!needTitle;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);
  const autoSentRef = useRef(false);
  const lastTopicRef = useRef(persona.key === "general" ? "" : persona.key); // follow-up நினைவு — தொடக்கம்: உதவியாளரின் துறை

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy]);

  // ஒரு நோக்கத் தலைப்பிலிருந்து வந்தால் — அந்தக் கேள்வியை தானாக அனுப்பு (ஒருமுறை)
  useEffect(() => {
    if (initialQuestion && !autoSentRef.current) {
      autoSentRef.current = true;
      send(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  const send = async (q) => {
    const question = (q ?? input).trim();
    if (!question || busy) return;
    setInput("");
    const hidden = needMode && q === initialQuestion; // தேவைப் பலன் — தானாக அனுப்பிய கேள்வி திரையில் வராது
    setMessages((m) => [...m, { role: "user", text: question, done: true, hidden }]);
    setBusy(true);
    try {
      let res = null;
      if (askAI) { try { res = await askAI(question, lastTopicRef.current); } catch (_) { res = null; } }
      if (!res || !asText(res.answer, "")) res = await ask(question, lastTopicRef.current);
      const { answer, category, ai } = res;
      if (category && category !== "general") lastTopicRef.current = category;
      setMessages((m) => [...m, { role: "astro", q: question, mode: ai ? "ai" : "engine", text: asText(answer, t("chat.noAnswer")), done: false }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "astro", error: true, text: t("chat.serverErr"), done: true }]);
    } finally {
      setBusy(false);
    }
  };

  const sendPremium = async () => {
    const question = input.trim();
    if (!question || busy || !askPremium) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: question, done: true }]);
    setBusy(true);
    try {
      const { answer } = await askPremium(question);
      setMessages((m) => [...m, { role: "astro", q: question, mode: "deep", text: asText(answer, t("chat.noAnswer2")), done: false, premium: true }]);
    } catch (e) {
      const msg = String(e?.message || "");
      if (msg !== "cancelled") {
        setMessages((m) => [...m, { role: "astro", error: true, text: t("chat.premiumErr"), done: true }]);
      }
    } finally {
      setBusy(false);
    }
  };

  const markDone = (idx) =>
    setMessages((m) => m.map((msg, i) => (i === idx ? { ...msg, done: true } : msg)));

  return (
    <div className="chat-wrap">
      <header className="chat-top">
        <button className="chat-back" onClick={onBack} aria-label={t("common.back")}>‹</button>
        <div className="chat-astro">
          <img className="chat-ava-img" src={persona.image} alt="" width="42" height="42" />
          <div style={{ minWidth: 0 }}>
            <div className="chat-ttl">{needMode ? needTitle : persona.name}</div>
            <div className="chat-sub">{needMode ? persona.name : persona.role}</div>
          </div>
        </div>
      </header>

      <div className="chat-scroll" ref={scrollRef}>
        <div className="chat-hero" data-persona-hero={persona.key}>
          <img src={persona.image} alt="" width="104" height="104" />
          <div className="chat-hero-name">{needMode ? needTitle : persona.name}</div>
          <div className="chat-hero-role">{needMode ? persona.name : persona.role}</div>
          {needMode ? (
            <p className="chat-hero-intro" data-need-line>{t("need.heroLine", { need: needTitle })}</p>
          ) : (
            <>
              <p className="chat-hero-intro">
                {t("chat.intro", { name: personName ? " " + personName : "", persona: persona.name })}{persona.intro}
              </p>
              <p className="chat-hero-intro" data-what-you-get style={{ marginTop: 4 }}>{t("chat.whatYouGet")}</p>
            </>
          )}
        </div>
        {messages.map((m, i) => m.hidden ? null : (
          <div key={i} className={`chat-row ${m.role}`}>
            {m.role === "astro" && <img className="chat-row-ava" src={persona.image} alt="" width="28" height="28" />}
            <div className={`chat-bubble ${m.role} ${m.premium ? "premium" : ""}`}>
              {m.premium && <div className="chat-premium-tag">{t("chat.premiumTag")}</div>}
              {m.role === "astro" && !m.done
                ? <TypingText text={m.text} onDone={() => markDone(i)} />
                : <span style={{ whiteSpace: "pre-wrap" }}>{m.text}</span>}
              {m.role === "astro" && m.done && !m.error && onReport && (
                <ReportLink onReport={(reason, comment) => onReport({ question: m.q || "", answer: m.text, reason, comment, mode: `${m.mode || "engine"}:${persona.key}` })} />
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="chat-row astro">
            <img className="chat-row-ava" src={persona.image} alt="" width="28" height="28" />
            <div className="chat-bubble astro chat-typing">
              <span className="dot" /><span className="dot" /><span className="dot" />
            </div>
          </div>
        )}
        {messages.length === 0 && !busy && !needMode && (
          <div className="chat-suggest" data-suggestions>
            {persona.suggestions.map((s) => (
              <button key={s} onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}
        {needMode && messages.length > 0 && !busy && (
          <div className="chat-hero-intro" style={{ textAlign: "center", marginTop: 4 }}>{t("need.askMore")}</div>
        )}
      </div>

      {/* அறிவிப்பு — ஒரு வரி, கீழே (Play Store: தானியங்கி உதவியாளர் என்று தெரிய வேண்டும்) */}
      <div className="chat-notice" data-ai-notice style={{ borderTop: "1px solid #e9dcc0", borderBottom: "none", fontSize: 11.5, padding: "6px 14px" }}>
        {t("chat.aiNotice")}
      </div>

      {askPremium && (
        <div className="chat-premium-row">
          <button className="chat-premium-btn" onClick={sendPremium} disabled={busy || !input.trim()}>
            {premiumLabel}
          </button>
          <span className="chat-premium-hint">{t("chat.premiumHint")}</span>
        </div>
      )}

      <div className="chat-input">
        <input
          type="text"
          value={input}
          placeholder={t("chat.placeholder")}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") send(); }}
        />
        <button className="chat-send" onClick={() => send()} disabled={busy || !input.trim()} aria-label={t("common.send")}><Send size={18} /></button>
      </div>
    </div>
  );
}
