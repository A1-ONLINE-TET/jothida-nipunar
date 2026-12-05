import { useState, useRef, useEffect } from "react";
import { Send, Mic, Bookmark, BookmarkCheck } from "lucide-react";
import "./chat.css";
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
// சேமித்த பதில்கள் (2026-12-03 — போட்டி ஒப்பீடு "My readings"): சாதனத்தில் மட்டும் (`jn_readings`, ≤30); கணக்குப் பக்கத்தில் பட்டியல்
export const READINGS_KEY = "jn_readings";
export function loadReadings() { try { const a = JSON.parse(localStorage.getItem(READINGS_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } }
export function saveReadings(list) { try { localStorage.setItem(READINGS_KEY, JSON.stringify(list.slice(0, 30))); } catch (_) { /* storage */ } }
// ஒரே கேள்வி மீண்டும் வந்ததா என ஒப்பிட — எழுத்து/நிறுத்தக்குறி/இடைவெளி நீக்கிய வடிவம்
const normQ = (q) => String(q || "").toLowerCase().replace(/[\s?!.,;:'"()\-–—]/g, "");
const SPEECH_LANG = { ta: "ta-IN", en: "en-IN", hi: "hi-IN" };

export default function ChatScreen({ ask, askAI, askPremium, onBack, onReport, persona: personaRaw, personName, initialQuestion = "", premiumLabel = "விரிவான பதில்", needTitle = "" }) {
  const { t, lang } = useLang();
  const persona = localizePersona(personaRaw, lang);
  const needMode = !!needTitle;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  // குரல் உள்ளீடு (2026-12-03): உலாவியின் பேச்சு அறிதல் — கிடைத்தால் மட்டும் ஒலிவாங்கிப் பொத்தான்; உரை input-இல் வரும், பயனர் அனுப்புவார்
  const toggleMic = () => {
    if (!SR) return;
    if (listening) { try { recRef.current && recRef.current.stop(); } catch (_) { /* ignore */ } setListening(false); return; }
    try {
      const r = new SR(); r.lang = SPEECH_LANG[lang] || "ta-IN"; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = (e) => { let txt = ""; for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript; setInput(txt); };
      r.onend = () => setListening(false); r.onerror = () => setListening(false);
      recRef.current = r; r.start(); setListening(true);
    } catch (_) { setListening(false); }
  };
  useEffect(() => () => { try { recRef.current && recRef.current.abort(); } catch (_) { /* ignore */ } }, []);
  const saveReading = (idx) => {
    const m = messages[idx]; if (!m || m.role !== "astro" || m.error) return;
    const list = loadReadings();
    list.unshift({ at: Date.now(), name: personName || "", title: needMode ? needTitle : persona.name, q: m.q || "", text: m.text });
    saveReadings(list);
    setMessages((ms) => ms.map((x, i) => (i === idx ? { ...x, saved: true } : x)));
  };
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
    // ஒரே கவலை மீண்டும் (2026-12-03): அதே கேள்வி முன்பே இந்த உரையாடலில் வந்திருந்தால் பதிலின் மேலே ஒரு மென்மையான குறிப்பு — கணக்கு மாறாது
    const repeat = !hidden && messages.some((m) => m.role === "user" && !m.hidden && normQ(m.text) === normQ(question));
    setMessages((m) => [...m, { role: "user", text: question, done: true, hidden }]);
    setBusy(true);
    try {
      let res = null;
      if (askAI) { try { res = await askAI(question, lastTopicRef.current); } catch (_) { res = null; } }
      if (!res || !asText(res.answer, "")) res = await ask(question, lastTopicRef.current, { need: hidden }); // hidden = தேவை ஓட்டின் தானியங்கிக் கேள்வி → சேவையகத்துக்கு need key
      const { answer, category, ai } = res;
      if (category) lastTopicRef.current = category; // "general"-உம் சேர்த்து — சுயப் பிரிவின் தொடர் கேள்விக்கு
      setMessages((m) => [...m, { role: "astro", q: question, mode: ai ? "ai" : "engine", text: asText(answer, t("chat.noAnswer")), done: false, repeat }]);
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
      const { answer } = await askPremium(question, lastTopicRef.current);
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
          {!needMode && (
            <p className="chat-hero-intro">
              {t("chat.intro", { name: personName ? " " + personName : "", persona: persona.name })}{persona.intro}
            </p>
          )}
        </div>
        {messages.map((m, i) => m.hidden ? null : (
          <div key={i} className={`chat-row ${m.role}`}>
            {m.role === "astro" && <img className="chat-row-ava" src={persona.image} alt="" width="28" height="28" />}
            <div className={`chat-bubble ${m.role} ${m.premium ? "premium" : ""}`}>
              {m.premium && <div className="chat-premium-tag">{t("chat.premiumTag")}</div>}
              {m.repeat && <div className="chat-repeat-note" data-chat-repeat>{t("chat.repeatNote")}</div>}
              {m.role === "astro" && !m.done
                ? <TypingText text={m.text} onDone={() => markDone(i)} />
                : <span style={{ whiteSpace: "pre-wrap" }}>{m.text}</span>}
              {m.role === "astro" && m.done && !m.error && (
                <button type="button" className="chat-save" data-chat-save onClick={() => !m.saved && saveReading(i)} aria-pressed={!!m.saved}>
                  {m.saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}{m.saved ? t("chat.saved") : t("chat.save")}
                </button>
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
      <div className="chat-notice" data-ai-notice style={{ borderTop: "1px solid #f4dcc0", borderBottom: "none", fontSize: 11.5, padding: "6px 14px" }}>
        {t("chat.aiNotice")}
      </div>

      {askPremium && (
        <div className="chat-premium-row">
          <button className="chat-premium-btn" onClick={sendPremium} disabled={busy || !input.trim()}>
            {premiumLabel}
          </button>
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
        {SR && <button type="button" className={`chat-mic${listening ? " on" : ""}`} data-chat-mic onClick={toggleMic} aria-pressed={listening} aria-label={t("chat.mic")} title={listening ? t("chat.listening") : t("chat.mic")}><Mic size={18} /></button>}
        <button className="chat-send" onClick={() => send()} disabled={busy || !input.trim()} aria-label={t("common.send")}><Send size={18} /></button>
      </div>
    </div>
  );
}
