import { useEffect, useState } from "react";
import { CalendarDays, Moon, CircleCheck, Ban, Bell, ChevronDown, Share2, LayoutGrid, ChevronRight, Sparkles, Flower2, Download, X } from "lucide-react";
import { shareCardOrText } from "../share-card.js";

import "./home.css";
import BottomNav from "./BottomNav.jsx";
import { kizhamai } from "./tools-data.js";
import { useLang } from "../i18n/index.js";
import { ZodiacRingDeco } from "./home-art.jsx";
import { useInstall } from "../install.js";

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

// பொதுச் சேவைகள் — 9 ஓடுகள் (ஒவ்வொன்றுக்கும் தனி ஓவியம் + மென்நிறப் பின்னணி). key-கள் App.jsx handleNav()-உடன் இணைகின்றன.
// பொதுச் சேவை ஓடுகளின் படங்கள்: `public/home/<key>.webp` (realistic 3D render, பின்னணி நீக்கியது — 2026-12-03 உரிமையாளர்: "பொம்மை போன்று இல்லாமல்")
const services = [
  { key: "rasi",       theme: "peach" },
  { key: "porutham",   theme: "rose" },
  { key: "numerology", theme: "sky" },
  { key: "names",      theme: "lilac" },
  { key: "festivals",  theme: "mint" },
  { key: "navagraha",  theme: "ice" },
  { key: "rashifinder", theme: "peach" }, // ராசி & நட்சத்திரம் கண்டறி (2026-12-03)
  { key: "jamakkol",   theme: "sky" },   // ஜாமக்கோள் ஆருடம் (2026-12-04 — உரிமையாளர்: "முகப்பு பக்கத்தில் வைத்துவிடு"; பிறப்பு விவரம் தேவையில்லை)
  { key: "prashna",    theme: "rose" },  // பிரச்னம் — கேட்ட நேரக் கட்டம் (2026-12-04)
];

const spaced = (s) => String(s || "").replace(/\s*[–—-]\s*/, " – ");
const spacedAll = (s) => String(s || "").replace(/\s*[–—-]\s*/g, " – ");

// வடிவமைப்பு: பயனர் கொடுத்த Sathya Astro மாதிரிப் படம் (2026-12-02) — தலைப்பு (சின்னம், பெயர், விளக்கு அலங்காரம்),
// இன்றைய பஞ்சாங்க அட்டை (விசேஷம் · இப்போது · திதி · நல்ல நேரம் · ராகு/எமகண்டம் · 3 பொத்தான்கள்), பொதுச் சேவைகள் 3×2, கீழ்ப்பட்டை.
export default function HomeScreen({ handle = () => {}, today = null, special = null, hasProfile = false }) {
  const inst = useInstall();
  const { lang, t, tNak, tTithi, tYogam, tKaranam, tGowri, tRashi, tWeekday, tPhase, tDir, tMonth, tFestival } = useLang();
  const [now, setNow] = useState(() => new Date());
  // "மேலும்" — யோகம், கரணம், சந்திர ராசி, உதயம்/அஸ்தமனம், குளிகை, அபிஜித், சூலம், சந்திராஷ்டமம் (சாதனத்தில் நினைவு)
  const [more, setMore] = useState(() => { try { return localStorage.getItem("jn_home_more") === "1"; } catch { return false; } });
  const toggleMore = () => setMore((v) => { const n = !v; try { localStorage.setItem("jn_home_more", n ? "1" : "0"); } catch {} return n; });
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  // தற்போது வசிக்கும் ஊர் அமைத்திருந்தால் (today.clockOff) "இப்போது" = அந்த ஊரின் கடிகாரம் — அட்டையின் நேரங்களின் அதே மண்டலம்
  const placeNow = today && Number.isFinite(today.clockOff) ? new Date(now.getTime() + (today.clockOff * 60 + now.getTimezoneOffset()) * 60000) : now;
  const status = nowStatus(today, placeNow, { t, tGowri });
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
        <button className="sa-brand" onClick={() => handle("home")} aria-label="Astro ஜோதிட நிபுணர்">
          <img className="sa-logo" src="/logo/sathya-astro.webp" alt="" width="328" height="328" decoding="async" fetchpriority="high" />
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

        {/* செயலியாக நிறுவு (PWA) — prompt கிடைத்தால் ஒரே தட்டல்; iOS Safari-இல் வழிமுறை (install.js) */}
        {inst.mode && (
          <div className={`install-card ${inst.mode}`} data-home-install role="region" aria-label={t("home.install.title")}>
            <span className="start-icon"><Download size={22} strokeWidth={2.2} /></span>
            <span className="start-copy">
              <b>{t("home.install.title")}</b>
              <small>{inst.mode === "ios" ? t("home.install.ios") : t("home.install.sub")}</small>
            </span>
            {inst.mode === "prompt" && (
              <button className="install-btn" data-home-install-btn onClick={inst.install}>{t("home.install.btn")}</button>
            )}
            <button className="install-x" data-home-install-x aria-label={t("common.close")} onClick={inst.dismiss}><X size={16} strokeWidth={2.4} /></button>
          </div>
        )}

        {/* ── இன்றைய பஞ்சாங்கம் (சுருக்கம்: தலைப்பு · இப்போது நிலை · திதி-நட்சத்திரம் · முதல் நல்ல நேரம் · ராகு காலம்; மீதி "மேலும்"-இல்) ── */}
        {today && (
          <section className="sa-panchang" data-home-today aria-label={t("home.today.title")}>
            <div className="sa-p-head">
              <span className="sa-p-cal"><CalendarDays size={22} strokeWidth={2.2} /></span>
              <div className="sa-p-title">
                <h2>{t("home.today.title")}</h2>
                <p>{weekdayTxt}, {today.greg}{today.tamil ? <> · <span style={{ whiteSpace: "nowrap" }}>{tMonth(today.tamil.month)} {today.tamil.day}</span></> : null}{today.place ? <> · <span data-home-place data-no-tx style={{ whiteSpace: "nowrap" }}>{today.place.split(",")[0].trim()}</span></> : null}</p>
              </div>
              <button className="sa-share" data-home-share aria-label={t("common.share")} onClick={share}><Share2 size={18} strokeWidth={2.2} /></button>
            </div>

            {status && (
              <div className={`sa-now ${status.good ? "good" : "bad"}`} data-home-now>
                {status.good ? <CircleCheck size={20} strokeWidth={2.4} /> : <Ban size={20} strokeWidth={2.4} />}
                <strong>{status.text}</strong>
                <span className="till">{t("pan.until", { time: status.until })}</span>
              </div>
            )}

            <div className="sa-brief" data-home-brief>
              {special && special.today.length > 0 && (
                <span className="chip fest" data-home-special><Bell size={14} strokeWidth={2.4} />{t("home.special.today", { list: special.today.map(tFestival).join(", ") })}</span>
              )}
              <span className="chip moon"><Moon size={14} strokeWidth={2.4} /><b>{tTithi(today.tithi)}</b>{paksha ? <> · {paksha}</> : null} · <b>{tNak(today.nakshatra)}</b></span>
              {good && <span className="chip good"><CircleCheck size={14} strokeWidth={2.4} />{t("pan.goodTime")} {spacedAll(good.split(" · ")[0])}</span>}
              <span className="chip bad"><Ban size={14} strokeWidth={2.4} />{t("pan.rahu")} {spaced(today.rahuKalam)}</span>
            </div>

            <button className="sa-more" data-home-today-head onClick={toggleMore} aria-expanded={more}>
              {t(more ? "common.less" : "common.more")} <ChevronDown size={16} strokeWidth={2.4} style={{ transition: "transform .18s", transform: more ? "rotate(180deg)" : "none" }} />
            </button>

            {more && (
              <div className="sa-more-box">
                {special && special.upcoming.length > 0 && (
                  <div className="sa-bell">
                    <Bell size={16} strokeWidth={2.2} />
                    <span>{special.upcoming.map((u, i) => <span key={i}>{i > 0 && <span className="dot"> · </span>}{u.when} {u.names.map(tFestival).join(", ")}</span>)}</span>
                  </div>
                )}
                {[
                  good ? [t("pan.goodTime"), spacedAll(good), "good"] : null,
                  [t("pan.rahu"), spaced(today.rahuKalam), "bad"],
                  today.yamagandam ? [t("pan.yama"), spaced(today.yamagandam), "bad"] : null,
                  today.kuligai ? [t("pan.kuligai"), spaced(today.kuligai), "bad"] : null,
                  today.abhijit ? [t("daily.abhijit"), spaced(today.abhijit), "good"] : null,
                  today.dp ? [t("pan.tithi"), `${tTithi(today.dp.tithi)} — ${today.dp.tithiUntil}`] : null,
                  today.dp ? [t("pan.nakshatra"), `${tNak(today.dp.nakshatra)} — ${today.dp.nakUntil}`] : null,
                  [t("pan.yogam"), tYogam(today.yogam)], [t("pan.karanam"), tKaranam(today.karanam)],
                  [t("daily.moonRashiLabel"), tRashi(today.moonRashi)],
                  [t("pan.sunriseSunset"), `${today.sunrise} – ${today.sunset}`],
                  today.soolam ? [t("pan.soolam"), tDir(today.soolam)] : null,
                  today.chandrashtama ? [t("pan.chandrashtama"), tRashi(today.chandrashtama)] : null,
                ].filter(Boolean).map(([l, v, tone]) => <div key={l} className="kv"><span>{l}</span><b className={tone || ""}>{v}</b></div>)}
                {today.gowri && (<>
                  <div className="kv-title">{t("pan.goodTime")} · {t("pan.day")}</div>
                  <div className="gowri">{today.gowri.day.map((x, i) => <span key={i} className={x.good ? "g" : "b"}>{x.from} – {x.to} {tGowri(x.ta)}</span>)}</div>
                  <div className="kv-title">{t("pan.goodTime")} · {t("pan.night")}</div>
                  <div className="gowri">{today.gowri.night.map((x, i) => <span key={i} className={x.good ? "g" : "b"}>{x.from} – {x.to} {tGowri(x.ta)}</span>)}</div>
                </>)}
              </div>
            )}

            {/* இரு தனித்துவமான பொத்தான்கள்: முழுப் பஞ்சாங்கம் (நீலம், நாட்காட்டி) · என் இன்றைய பலன் (காவி, ஜாதகம் சார்ந்தது) */}
            <div className="sa-actions">
              <button className="sa-act full" data-home-full-panchang onClick={() => handle("calendar")}>
                <span className="ico"><CalendarDays size={20} strokeWidth={2.2} /></span>
                <span className="lbl">{t("home.today.full")}</span>
              </button>
              <button className="sa-act daily" data-home-daily onClick={() => handle("daily")}>
                <span className="ico"><Sparkles size={20} strokeWidth={2.2} /></span>
                <span className="lbl">{t("home.today.daily")}</span>
              </button>
            </div>
          </section>
        )}

        {/* ── பொதுச் சேவைகள் ── */}
        <h2 className="sa-section"><i /><Flower2 size={18} strokeWidth={2.2} className="lotus" aria-hidden="true" />{t("home.services.title")}<Flower2 size={18} strokeWidth={2.2} className="lotus" aria-hidden="true" /><i /></h2>
        <section className="sa-services" aria-label={t("home.servicesAria")}>
          {services.map(({ key, theme }) => (
            <button key={key} className={`sa-card ${theme}`} data-home-service={key} onClick={() => handle(key)}>
              <img className="sa-art" src={`/home/${key}.webp`} alt="" width="240" height="200" loading="lazy" decoding="async" />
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
