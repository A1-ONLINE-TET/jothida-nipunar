import { useEffect, useState } from "react";
import { CalendarDays, Moon, CircleCheck, Ban, Bell, ChevronDown, Share2, LayoutGrid, ChevronRight } from "lucide-react";
import { shareCardOrText } from "../share-card.js";

import "./home.css";
import BottomNav from "./BottomNav.jsx";
import { kizhamai } from "./tools-data.js";
import { useLang } from "../i18n/index.js";
import { ZodiacWheelArt, RingsArt, NumbersArt, BabyArt, TempleArt, NavagrahaArt, LampDeco, ZodiacRingDeco, BrandMark } from "./home-art.jsx";

// ── நேர உதவிகள் ("HH:MM" → நிமிடம்) ──
const toMin = (hm) => { const [h, m] = String(hm || "").split(":").map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : NaN; };
const span = (range) => { const [a, b] = String(range || "").split(/\s*[–—-]\s*/); return [toMin(a), toMin(b)]; };
const hm = (min) => { const t = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
// கௌரி பஞ்சாங்கத்தின் அடுத்தடுத்த நல்ல பாகங்களை இணைத்து, தவிர்க்க வேண்டிய நேரங்களை (ராகு காலம், எமகண்டம், குளிகை) அவற்றிலிருந்து
// கழித்து "06:11–09:03 · 10:29–11:56" என்று தரும் — "நல்ல நேரம்" பட்டியலும் "தவிர்க்க" பட்டியலும் ஒன்றுக்கொன்று முரண்படாது.
const goodSpans = (slots, avoid = []) => {
  let spans = [];
  for (const x of slots || []) {
    if (!x.good) continue;
    const a = toMin(x.from); let b = toMin(x.to); if (b <= a) b += 1440;
    const last = spans[spans.length - 1];
    if (last && (last[1] === a || last[1] === a + 1440)) last[1] = last[1] === a ? b : b + 1440; else spans.push([spans.length && a < spans[spans.length - 1][1] ? a + 1440 : a, spans.length && a < spans[spans.length - 1][1] ? b + 1440 : b]);
  }
  for (const r of avoid) {
    const [x, y] = span(r); if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    spans = spans.flatMap(([a, b]) => (y <= a || x >= b) ? [[a, b]] : [[a, Math.max(a, x)], [Math.min(b, y), b]]);
  }
  return spans.filter(([a, b]) => b - a >= 20).map(([a, b]) => `${hm(a)}–${hm(b)}`).join(" · ");
};
// இப்போது நடப்பது: ராகு காலம் / எமகண்டம் / குளிகை, இல்லையெனில் கௌரி பஞ்சாங்கத்தின் நடப்புப் பாகம்.
// L = { t, tGowri } — தேர்ந்த மொழியில் உரை.
function nowStatus(today, now, L) {
  if (!today) return null;
  const m = now.getHours() * 60 + now.getMinutes();
  for (const [key, range] of [["pan.rahu", today.rahuKalam], ["pan.yama", today.yamagandam], ["pan.kuligai", today.kuligai]]) {
    const [a, b] = span(range); if (m >= a && m < b) return { good: false, text: L.t("now.in", { x: L.t(key) }), until: String(range).split(/[–—-]/)[1].trim() };
  }
  // உதயத்துக்கு முன் = முந்தைய நாளின் இரவுப் பாகம் (இங்கே இல்லை) — அப்போது எதுவும் காட்டுவதில்லை.
  if (m < toMin(today.sunrise)) return null;
  for (const x of [...(today.gowri?.day || []), ...(today.gowri?.night || [])]) {
    const a = toMin(x.from); let b = toMin(x.to); if (b <= a) b += 1440;
    if (m >= a && m < b) return { good: x.good, text: L.t(x.good ? "now.good" : "now.avoid", { x: L.tGowri(x.ta) }), until: x.to };
  }
  return null;
}

// பொதுச் சேவைகள் — 6 ஓடுகள் (ஒவ்வொன்றுக்கும் தனி ஓவியம் + மென்நிறப் பின்னணி). key-கள் App.jsx handleNav()-உடன் இணைகின்றன.
const services = [
  { key: "rasi",       Art: ZodiacWheelArt, theme: "peach" },
  { key: "porutham",   Art: RingsArt,       theme: "rose" },
  { key: "numerology", Art: NumbersArt,     theme: "sky" },
  { key: "names",      Art: BabyArt,        theme: "lilac" },
  { key: "festivals",  Art: TempleArt,      theme: "mint" },
  { key: "navagraha",  Art: NavagrahaArt,   theme: "ice" },
];

const spaced = (s) => String(s || "").replace(/\s*[–—-]\s*/, " – ");
const spacedAll = (s) => String(s || "").replace(/\s*[–—-]\s*/g, " – ");

// வடிவமைப்பு: பயனர் கொடுத்த Sathya Astro மாதிரிப் படம் (2026-12-02) — தலைப்பு (சின்னம், பெயர், விளக்கு அலங்காரம்),
// இன்றைய பஞ்சாங்க அட்டை (விசேஷம் · இப்போது · திதி · நல்ல நேரம் · ராகு/எமகண்டம் · 3 பொத்தான்கள்), பொதுச் சேவைகள் 3×2, கீழ்ப்பட்டை.
export default function HomeScreen({ handle = () => {}, today = null, special = null, hasProfile = false }) {
  const { lang, t, tNak, tTithi, tYogam, tKaranam, tGowri, tRashi, tWeekday, tPhase, tDir, tMonth, tFestival } = useLang();
  const [now, setNow] = useState(() => new Date());
  // "மேலும்" — யோகம், கரணம், சந்திர ராசி, உதயம்/அஸ்தமனம், குளிகை, அபிஜித், சூலம், சந்திராஷ்டமம் (சாதனத்தில் நினைவு)
  const [more, setMore] = useState(() => { try { return localStorage.getItem("jn_home_more") === "1"; } catch { return false; } });
  const toggleMore = () => setMore((v) => { const n = !v; try { localStorage.setItem("jn_home_more", n ? "1" : "0"); } catch {} return n; });
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  const status = nowStatus(today, now, { t, tGowri });
  const paksha = today && today.tithi !== "பௌர்ணமி" && today.tithi !== "அமாவாசை" ? tPhase(today.waxing ? "வளர்பிறை" : "தேய்பிறை") : "";
  const weekdayTxt = today ? (lang === "ta" ? kizhamai(today.weekday) : tWeekday(today.weekday)) : "";
  const dateLine = today ? `${weekdayTxt}, ${today.greg}${today.tamil ? ` · ${tMonth(today.tamil.month)} ${today.tamil.day}` : ""}` : "";
  const good = today?.gowri ? goodSpans(today.gowri.day, [today.rahuKalam, today.yamagandam, today.kuligai]) : "";

  const share = () => {
    if (!today) return;
    const rows = [
      special && special.today.length > 0 ? { value: t("home.special.today", { list: special.today.map(tFestival).join(", ") }), tone: "good" } : null,
      { label: t("pan.tithi"), value: `${tTithi(today.tithi)}${paksha ? ` · ${paksha}` : ""} · ${tNak(today.nakshatra)}` },
      good ? { label: t("pan.goodTime"), value: good, tone: "good" } : null,
      { label: t("pan.rahu"), value: `${spaced(today.rahuKalam)}${today.yamagandam ? ` · ${t("pan.yama")} ${spaced(today.yamagandam)}` : ""}`, tone: "bad" },
    ].filter(Boolean);
    const text = [`${t("home.today.title")} — ${dateLine}`, ...rows.map((r) => (r.label ? `${r.label}: ` : "") + r.value), "— Sathya Astro · www.sathyaastro.com"].join("\n");
    shareCardOrText({ title: t("home.today.title"), subtitle: dateLine, rows }, text);
  };

  return (
    <main className="app-shell home-v3">
      {/* ── தலைப்பு ── */}
      <header className="sa-header">
        <ZodiacRingDeco className="sa-deco-wheel" />
        <LampDeco className="sa-deco-lamp" />
        <button className="sa-brand" onClick={() => handle("home")} aria-label="Sathya Astro">
          <span className="sa-brand-row">
            <BrandMark className="sa-logo-mark" />
            <span className="sa-brand-name">
              <span className="n">Sathya</span> <span className="o">Astro</span>
              <svg className="swoosh" viewBox="0 0 120 30" aria-hidden="true">
                <path d="M4 26 C 40 6, 80 4, 112 10" fill="none" stroke="#f07a1f" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M112 4 l2.6 5.4 5.8.6-4.4 4 1.2 5.8-5.2-3-5.2 3 1.2-5.8-4.4-4 5.8-.6z" fill="#f07a1f" />
              </svg>
            </span>
          </span>
          <span className="sa-brand-sub"><i /> ஜோதிட நிபுணர் <i /></span>
          <span className="sa-brand-tag">பாரம்பரிய வேத ஜோதிடம்</span>
        </button>
      </header>

      <div className="sa-body">
        {/* புதிய பயனருக்கு மட்டும்: பிறப்பு விவரம் உள்ளிட அழைப்பு */}
        {!hasProfile && (
          <button className="start-card" data-home-start onClick={() => handle("newchart")}>
            <span className="start-icon"><LayoutGrid size={24} strokeWidth={1.9} /></span>
            <span className="start-copy"><b>{t("home.start.title")}</b><small>{t("home.start.sub")}</small></span>
            <span className="start-go" aria-hidden="true"><ChevronRight size={19} strokeWidth={2.6} /></span>
          </button>
        )}

        {/* ── இன்றைய பஞ்சாங்கம் ── */}
        {today && (
          <section className="sa-panchang" data-home-today aria-label={t("home.today.title")}>
            <div className="sa-p-head">
              <CalendarDays className="sa-p-cal" strokeWidth={2.2} />
              <div className="sa-p-title">
                <h2>{t("home.today.title")}</h2>
                <p>{weekdayTxt}, {today.greg}{today.tamil ? <> · <span style={{ whiteSpace: "nowrap" }}>{tMonth(today.tamil.month)} {today.tamil.day}</span></> : null}</p>
              </div>
              <button className="sa-more" data-home-today-head onClick={toggleMore} aria-expanded={more}>
                {t(more ? "common.less" : "common.more")} <ChevronDown size={18} strokeWidth={2.4} style={{ transition: "transform .18s", transform: more ? "rotate(180deg)" : "none" }} />
              </button>
            </div>

            {special && (special.today.length > 0 || special.upcoming.length > 0) && (
              <div className="sa-bell" data-home-special>
                <Bell size={18} strokeWidth={2.2} />
                <span>
                  {special.today.length > 0 && <b>{t("home.special.today", { list: special.today.map(tFestival).join(", ") })}</b>}
                  {special.today.length > 0 && special.upcoming.length > 0 && <span className="dot"> · </span>}
                  {special.upcoming.map((u, i) => <span key={i}>{i > 0 && <span className="dot"> · </span>}{u.when} {u.names.map(tFestival).join(", ")}</span>)}
                </span>
              </div>
            )}

            {status && (
              <div className={`sa-now ${status.good ? "good" : "bad"}`} data-home-now>
                {status.good ? <CircleCheck size={22} strokeWidth={2.4} /> : <Ban size={22} strokeWidth={2.4} />}
                <strong>{status.text}</strong>
                <span className="till">{t("pan.until", { time: status.until })}</span>
              </div>
            )}

            <div className="sa-rows">
              <div className="sa-row">
                <Moon size={18} strokeWidth={2.2} className="ic moon" />
                <span><b>{tTithi(today.tithi)}</b>{paksha ? <> · {paksha}</> : null} · <b>{tNak(today.nakshatra)}</b></span>
              </div>
              {good && (
                <div className="sa-row">
                  <CircleCheck size={18} strokeWidth={2.2} className="ic good" />
                  <span>{t("pan.goodTime")} : {good.split(" · ").map((g, i) => <span key={i} className="t good">{i > 0 && <span className="sep"> · </span>}{spacedAll(g)}</span>)}</span>
                </div>
              )}
              <div className="sa-row">
                <Ban size={18} strokeWidth={2.2} className="ic bad" />
                <span>{t("pan.rahu")} : <span className="t bad">{spaced(today.rahuKalam)}</span>
                  {today.yamagandam ? <><span className="gap" />{t("pan.yama")} : <span className="t bad">{spaced(today.yamagandam)}</span></> : null}</span>
              </div>

              {more && (
                <div className="sa-more-box">
                  {[
                    [t("pan.yogam"), tYogam(today.yogam)], [t("pan.karanam"), tKaranam(today.karanam)],
                    [t("daily.moonRashiLabel"), tRashi(today.moonRashi)],
                    [t("pan.sunriseSunset"), `${today.sunrise} – ${today.sunset}`],
                    today.kuligai ? [t("pan.kuligai"), spaced(today.kuligai)] : null, today.abhijit ? [t("daily.abhijit"), spaced(today.abhijit)] : null,
                    today.soolam ? [t("pan.soolam"), tDir(today.soolam)] : null,
                    today.chandrashtama ? [t("pan.chandrashtama"), tRashi(today.chandrashtama)] : null,
                  ].filter(Boolean).map(([l, v]) => <div key={l} className="kv"><span>{l}</span><b>{v}</b></div>)}
                  {today.gowri && (<>
                    <div className="kv-title">{t("pan.goodTime")} · {t("pan.day")}</div>
                    <div className="gowri">{today.gowri.day.map((x, i) => <span key={i} className={x.good ? "g" : "b"}>{x.from} – {x.to} {tGowri(x.ta)}</span>)}</div>
                    <div className="kv-title">{t("pan.goodTime")} · {t("pan.night")}</div>
                    <div className="gowri">{today.gowri.night.map((x, i) => <span key={i} className={x.good ? "g" : "b"}>{x.from} – {x.to} {tGowri(x.ta)}</span>)}</div>
                  </>)}
                </div>
              )}
            </div>

            <div className="sa-actions">
              <button className="sa-btn" data-home-full-panchang onClick={() => handle("calendar")}><CalendarDays size={18} strokeWidth={2.2} /> {t("home.today.full")}</button>
              <button className="sa-btn" data-home-daily onClick={() => handle("daily")}><span className="em" aria-hidden="true">🪔</span> {t("home.today.daily")}</button>
              <button className="sa-btn sa-share" data-home-share aria-label={t("common.share")} onClick={share}><Share2 size={19} strokeWidth={2.2} /></button>
            </div>
          </section>
        )}

        {/* ── பொதுச் சேவைகள் ── */}
        <h2 className="sa-section"><i /><span className="lotus" aria-hidden="true">🪷</span>{t("home.services.title")}<span className="lotus" aria-hidden="true">🪷</span><i /></h2>
        <section className="sa-services" aria-label={t("home.servicesAria")}>
          {services.map(({ key, Art, theme }) => (
            <button key={key} className={`sa-card ${theme}`} data-home-service={key} onClick={() => handle(key)}>
              <Art className="sa-art" />
              <span className="sa-card-title">{t(`svc.${key}.t`)}</span>
              <span className="sa-card-bar" />
            </button>
          ))}
        </section>
      </div>

      <BottomNav active="home" onNav={handle} />
    </main>
  );
}
