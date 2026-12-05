import { NAMES_BY_SOUND, SOUND_FAMILIES } from "./names-data.js";
import { useEffect, useState } from "react";
import {
  ChevronRight, Share2, TriangleAlert, CircleCheck, ChevronLeft,
} from "lucide-react";

import BottomNav from "./BottomNav.jsx";
import { NAME_SYLLABLES, NUMBER_INFO, NAK_DEITY, numerologyOf, kizhamai } from "./tools-data.js";
import { generateHoroscope, geocodeCity, searchPlacesOSM, getNakshatraLord, poruthamProfile, NAKSHATRAS, RASHIS } from "../almanac.js";
import { useLang } from "../i18n/index.js";
import { useProse } from "../prose.js";

// ── பகிரப்படும் நடை (App.jsx-இன் card/ink tokens-உடன் ஒத்தது) ──
const page = { minHeight: "100vh", fontFamily: "'Noto Sans Tamil','Segoe UI',system-ui,sans-serif", color: "#1f2d4d" };
const wrap = { maxWidth: 430, margin: "0 auto", padding: "18px 20px 104px" };
const card = { background: "#ffffff", border: "1px solid #efe4d6", borderRadius: 18, padding: 16, boxShadow: "0 10px 34px -14px rgba(27,58,107,0.14), 0 1px 4px rgba(27,58,107,0.04)", marginBottom: 12 };
const h2 = { fontSize: 20, fontWeight: 700, margin: "0 0 2px", color: "#1b3a6b" };
const sub = { fontSize: 13, color: "#5a6478", margin: "0 0 16px", lineHeight: 1.6 };
const secTitle = { fontSize: 15, fontWeight: 700, color: "#1b3a6b", marginBottom: 10 };
const chip = { fontSize: 12, fontWeight: 600, padding: "4px 11px", borderRadius: 999, lineHeight: 1.5, display: "inline-block" };
const backBtn = { display: "inline-flex", alignItems: "center", gap: 4, minHeight: 40, padding: "0 16px 0 10px", marginBottom: 12, background: "#ffffff", border: "1px solid #efe4d6", borderRadius: 999, color: "#f07a1f", fontSize: 13.5, fontWeight: 600, cursor: "pointer" };
const input = { width: "100%", padding: "13px 15px", background: "#fffdfa", border: "1.5px solid #e0d4c4", borderRadius: 12, color: "#1f2d4d", fontSize: 16, outline: "none", boxSizing: "border-box" };
const label = { display: "block", marginBottom: 6, fontSize: 13, color: "#3b4a66", fontWeight: 600 };
const note = { fontSize: 11.5, color: "#9aa0ad", textAlign: "center", lineHeight: 1.6, margin: "4px 0 0" };
const iconBox = (bg, fg) => ({ width: 40, height: 40, borderRadius: 12, background: bg, color: fg, display: "grid", placeItems: "center", flexShrink: 0 });

function Back({ onBack, text = "பின்" }) {
  return <button data-back style={backBtn} onClick={onBack}><ChevronLeft size={18} />{text}</button>;
}

// ═══════════════════════════════════════════════════════════════════
// 12 ராசி பலன் — ராசியைத் தேர்ந்தெடுத்தால் அன்றைய கோசார பலன் (server கணக்கு)
// ═══════════════════════════════════════════════════════════════════
const RASHI_GLYPH = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => g + "\uFE0E"); // text presentation
const isoOffset = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const MODES = ["today", "tomorrow", "week", "month", "year"];
const dShort = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("ta-IN", { day: "numeric", month: "long" });
const dWeek = (iso) => ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"][new Date(iso + "T00:00:00").getDay()];
// நிலை நிறங்கள் (நல்லது / கவனம் / நடுநிலை); காட்சிப் பெயர் t() வழியே (moodLabel)
const MOOD = { good: { c: "#1e7d32", bg: "#e6f5e8" }, caution: { c: "#d32f2f", bg: "#fdecea" }, neutral: { c: "#3b4a66", bg: "#faf6f0" } };
const moodLabel = (t, k) => t(k === "good" ? "rasi.mood.good" : k === "caution" ? "rasi.mood.caution" : "rasi.mood.neutral");

export function RasiPalanScreen({ rashis, defaultRashi = null, fetchPalan, fetchPeriod, onNav, onShare }) {
  const { lang, t, tRashi, tPlanet, tNak, tTithi, tWeekday, tColor, tGem } = useLang();
  const pr = useProse();
  const [rashi, setRashi] = useState(defaultRashi);
  const [mode, setMode] = useState("today");
  const [data, setData] = useState(null);     // இன்று / நாளை
  const [pdata, setPdata] = useState(null);   // வாரம் / மாதம் / ஆண்டு
  const [state, setState] = useState("idle"); // idle | loading | error
  const day = mode === "tomorrow" ? 1 : 0;
  const isDaily = mode === "today" || mode === "tomorrow";

  useEffect(() => {
    if (rashi == null) return;
    let alive = true;
    setState("loading");
    const job = isDaily ? fetchPalan(rashi, day === 0 ? null : isoOffset(day)).then((r) => { if (alive) setData(r); })
                        : fetchPeriod(rashi, mode).then((r) => { if (alive) setPdata(r); });
    job.then(() => { if (alive) setState("idle"); }).catch(() => { if (alive) { setData(null); setPdata(null); setState("error"); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rashi, mode]);

  const g = data?.gochara;
  const mood = g ? (g.overallMood === "good" ? { t: t("rasi.mood.good"), c: "#1e7d32", bg: "#e6f5e8" } : g.overallMood === "caution" ? { t: t("rasi.mood.cautionDay"), c: "#d32f2f", bg: "#fdecea" } : { t: t("rasi.mood.neutralDay"), c: "#3b4a66", bg: "#faf6f0" }) : null;
  const moon = g?.results.find((r) => r.ta === "சந்திரன்");
  const good = g ? g.results.filter((r) => r.effect === "good").map((r) => r.ta) : [];
  const bad = g ? g.results.filter((r) => r.effect === "bad").map((r) => r.ta) : [];
  const dayWord = t(day === 0 ? "rasi.dayToday" : "rasi.dayTomorrow");
  const shareText = () => data ? [
    `${data.rashi} ராசி — ${dayWord} (${data.date.dateStr})`,
    mood.t + (g.isChandrashtama ? " — சந்திராஷ்டமம்" : ""),
    data.guruPeyarchi ? `குரு: ${data.guruPeyarchi.desc}` : "",
    data.remedy?.dayInfo?.remedy ? `இன்றைய வழிபாடு: ${data.remedy.dayInfo.remedy}` : "",
    `அதிர்ஷ்ட எண்கள்: ${(data.luckyNums || []).join(", ")}`,
    "— ஜோதிட நிபுணர்",
  ].filter(Boolean).join("\n") : "";
  // WhatsApp status அளவுப் படம் (2026-12-05) — அதே தகவல்
  const shareCard = () => ({ format: "status", title: `${data.rashi} ராசி பலன்`, subtitle: `${dayWord} · ${data.date.dateStr}`,
    headline: mood.t + (g.isChandrashtama ? " — சந்திராஷ்டமம்" : ""), headlineTone: g.overallMood === "good" ? "good" : g.overallMood === "caution" ? "bad" : "",
    rows: [
      good.length ? { label: "சாதகமான கோள்கள்", value: good.join(", "), tone: "good" } : null,
      bad.length ? { label: "கவனம்", value: bad.join(", "), tone: "bad" } : null,
      data.guruPeyarchi ? { label: "குரு", value: data.guruPeyarchi.desc } : null,
      data.remedy?.dayInfo?.remedy ? { label: "இன்றைய வழிபாடு", value: data.remedy.dayInfo.remedy } : null,
      (data.luckyNums || []).length ? { label: "அதிர்ஷ்ட எண்கள்", value: data.luckyNums.join(", ") } : null,
    ].filter(Boolean) });

  return (
    <div style={page}>
      <div style={wrap}>
        <Back onBack={() => onNav("home")} text={t("common.back")} />
        <h2 style={h2}>{t("svc.rasi.t")}</h2>
        <p style={sub}>{t("rasi.choose")}</p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 14 }}>
          {rashis.map((r, i) => {
            const on = rashi === i;
            return (
              <button key={i} data-rashi={i} onClick={() => setRashi(i)} style={{ padding: "10px 2px 8px", borderRadius: 14, cursor: "pointer", textAlign: "center",
                border: on ? "1px solid #f07a1f" : "1px solid #efe4d6", background: on ? "#f07a1f" : "#ffffff", color: on ? "#ffffff" : "#1f2d4d" }}>
                <span style={{ display: "block", fontSize: 18, lineHeight: 1.2, color: on ? "#f7e2a6" : "#d9610e" }}>{RASHI_GLYPH[i]}</span>
                <span style={{ display: "block", fontSize: 12.5, fontWeight: on ? 700 : 500 }}>{tRashi(r)}</span>
              </button>
            );
          })}
        </div>

        {rashi == null && (
          <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13, lineHeight: 1.7 }}>
            {t("rasi.dontKnow")}
          </div>
        )}

        {rashi != null && (
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {MODES.map((k) => (
              <button key={k} data-mode={k} onClick={() => setMode(k)} style={{ flex: "1 1 auto", minHeight: 38, padding: "9px 2px", borderRadius: 999, fontSize: 12.5, fontWeight: mode === k ? 700 : 500, cursor: "pointer", whiteSpace: "nowrap",
                border: mode === k ? "1px solid #f07a1f" : "1px solid #efe4d6", background: mode === k ? "#f07a1f" : "#ffffff", color: mode === k ? "#ffffff" : "#3b4a66" }}>{t("rasi.mode." + k)}</button>
            ))}
          </div>
        )}

        {rashi != null && state === "loading" && <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13 }}>{t("common.computing")}</div>}
        {rashi != null && state === "error" && <div style={{ ...card, textAlign: "center", color: "#d32f2f", fontSize: 13 }}>{t("rasi.fetchFail")}</div>}

        {rashi != null && state === "idle" && !isDaily && pdata && pdata.period === mode && (
          <PeriodPalan p={pdata} onNav={onNav} onShare={onShare} />
        )}

        {rashi != null && state === "idle" && isDaily && data && (<>
          <div data-palan style={{ ...card, background: mood.bg, border: "none", boxShadow: "none" }}>
            <div style={{ fontSize: 12.5, color: "#3b4a66", marginBottom: 2 }}>{tRashi(data.rashi)} {t("result.rashi")} · {data.date.dateStr} · {lang === "ta" ? kizhamai(data.date.dayName) : tWeekday(data.date.dayName)}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: mood.c, lineHeight: 1.4 }}>{mood.t}</div>
            {g.isChandrashtama && (
              <div style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 8, fontSize: 13, color: "#d32f2f", lineHeight: 1.6 }}>
                <TriangleAlert size={16} style={{ flexShrink: 0, marginTop: 3 }} />
                <span><b>{t("pan.chandrashtama")}</b> — {t("rasi.chandrashtamaNote", { day: dayWord })}</span>
              </div>
            )}
          </div>

          <div style={card}>
            <div style={secTitle}>{t("rasi.planetState", { day: dayWord })}</div>
            {moon && <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginBottom: 8 }}>{t("rasi.planetInRashi", { planet: tPlanet("சந்திரன்"), rashi: tRashi(moon.rashi) })} — {t("house.n", { n: moon.houseFromMoon })}</div>}
            {good.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, color: "#5a6478", marginBottom: 5 }}>{t("rasi.goodPlanets")}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{good.map((p) => <span key={p} style={{ ...chip, background: "#e6f5e8", color: "#1e7d32" }}>{tPlanet(p)}</span>)}</div>
              </div>
            )}
            {bad.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: "#5a6478", marginBottom: 5 }}>{t("rasi.cautionPlanets")}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{bad.map((p) => <span key={p} style={{ ...chip, background: "#fdecea", color: "#d32f2f" }}>{tPlanet(p)}</span>)}</div>
              </div>
            )}
          </div>

          <div style={card}>
            <div style={secTitle}>{t("rasi.longTerm")}</div>
            {data.guruPeyarchi && (
              <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginBottom: 8 }}>
                <b style={{ color: "#1f2d4d" }}>{tPlanet("குரு")}</b> — {t("rasi.inRashiHouse", { rashi: tRashi(data.guruPeyarchi.rashi), house: t("house.n", { n: data.guruPeyarchi.houseFromMoon }) })}: {pr(data.guruPeyarchi.desc)}
              </div>
            )}
            {data.saniTransit && (
              <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginBottom: 8 }}>
                <b style={{ color: "#1f2d4d" }}>{tPlanet("சனி")}</b> — {t("rasi.inRashiHouse", { rashi: tRashi(data.saniTransit.rashi), house: t("house.n", { n: data.saniTransit.houseFromMoon }) })}: {pr(data.saniTransit.desc)}
              </div>
            )}
            {data.sadeSati && (
              <span style={{ ...chip, background: data.sadeSati.active ? "#fdecea" : "#e6f5e8", color: data.sadeSati.active ? "#d32f2f" : "#1e7d32" }}>
                {data.sadeSati.active ? `${data.sadeSati.isEzharai ? t("rasi.ezharai") + " — " : ""}${data.sadeSati.phase}${data.sadeSati.stage ? ` (${data.sadeSati.stage})` : ""}` : t("rasi.noEzharai")}
              </span>
            )}
          </div>

          <div style={card}>
            <div style={secTitle}>{t("rasi.todo", { day: dayWord })}</div>
            {[
              [t("pan.tithi"), t("rasi.tithiNak", { tithi: tTithi(data.panchang.tithi), nak: tNak(data.panchang.nakshatra) })],
              data.remedy?.tithiInfo?.activity ? [t("rasi.activity"), data.remedy.tithiInfo.activity] : null,
              data.remedy?.dayInfo?.remedy ? [t("rasi.worship"), data.remedy.dayInfo.remedy] : null,
              data.remedy?.dayInfo?.donate ? [t("common.donate"), data.remedy.dayInfo.donate] : null,
              data.remedy?.dayInfo?.avoid ? [t("rasi.avoid"), data.remedy.dayInfo.avoid] : null,
              data.panchaka ? [t("rasi.panchakam"), pr(`${data.panchaka.name} — ${data.panchaka.avoid}`)] : null,
            ].filter(Boolean).map(([k, v], i) => (
              <div key={k} style={{ display: "flex", gap: 12, padding: "8px 0", borderTop: i ? "1px solid #f6efe6" : "none", fontSize: 13, lineHeight: 1.6 }}>
                <span style={{ width: 92, flexShrink: 0, color: "#5a6478" }}>{k}</span>
                <span style={{ color: "#1f2d4d" }}>{v}</span>
              </div>
            ))}
          </div>

          <div style={card}>
            <div style={secTitle}>{t("rasi.tipsFor", { rashi: tRashi(data.rashi) })}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                [t("rasi.lord"), data.remedy?.rashiInfo?.lord], [t("rasi.deity"), data.remedy?.rashiInfo?.deity],
                [t("rasi.color"), data.remedy?.rashiInfo?.color ? tColor(data.remedy.rashiInfo.color) : null], [t("common.gem"), data.remedy?.rashiInfo?.gem ? tGem(data.remedy.rashiInfo.gem) : null],
                [t("lucky.numbers"), (data.luckyNums || []).join(", ")],
              ].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} style={{ background: "#fffcf7", borderRadius: 12, padding: "9px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "#5a6478" }}>{k}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1b3a6b" }}>{v}</div>
                </div>
              ))}
            </div>
            {data.remedy?.rashiInfo?.mantra && <div style={{ fontSize: 13, color: "#3b4a66", marginTop: 10 }}>{t("common.mantra")}: <b style={{ color: "#1f2d4d" }}>{data.remedy.rashiInfo.mantra}</b></div>}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
            <button data-share onClick={() => onShare(`${data.rashi} ராசி பலன்`, shareText(), shareCard())} style={{ padding: "12px 0", borderRadius: 14, border: "1.5px solid #f6c99c", background: "#ffffff", color: "#f07a1f", fontSize: 13.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Share2 size={16} /> {t("common.share")}
            </button>
            <button data-personal onClick={() => onNav("daily")} style={{ padding: "12px 0", borderRadius: 14, border: "1px solid #f07a1f", background: "#f07a1f", color: "#ffffff", fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
              {t("rasi.personal")}
            </button>
          </div>
        </>)}
      </div>
      <BottomNav active="" onNav={onNav} />
    </div>
  );
}


// ── வாரம் / மாதம் / ஆண்டு — கோசாரக் கணக்கின் காட்சி ──
function PlanetRows({ rows, dated = false }) {
  const { t, tPlanet, tRashi } = useLang();
  return rows.map((r, i) => (
    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "9px 0", borderTop: i ? "1px solid #f6efe6" : "none" }}>
      <div style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.6, color: "#3b4a66" }}>
        {dated && <span style={{ color: "#5a6478" }}>{dShort(r.iso)} · </span>}
        <b style={{ color: "#1f2d4d" }}>{tPlanet(r.ta)}</b> {dated ? "→" : "—"} {tRashi(r.rashi)} ({t("house.n", { n: r.house })})
        {r.theme && <span style={{ display: "block", fontSize: 12, color: "#5a6478" }}>{pr(r.theme)}</span>}
      </div>
      <span style={{ ...chip, flexShrink: 0, background: r.effect === "good" ? "#e6f5e8" : r.effect === "bad" ? "#fdecea" : "#faf6f0", color: r.effect === "good" ? "#1e7d32" : r.effect === "bad" ? "#d32f2f" : "#3b4a66" }}>
        {r.effect === "good" ? t("rasi.effect.good") : r.effect === "bad" ? t("rasi.mood.caution") : t("rasi.effect.neutral")}
      </span>
    </div>
  ));
}

function PeriodPalan({ p, onNav, onShare }) {
  const { t, tRashi, tPlanet, tWeekday } = useLang();
  if (p.period === "year") {
    return (<>
      <div data-period="year" style={card}>
        <div style={secTitle}>{t("rasi.yearState", { rashi: tRashi(p.rashi), year: p.year })}</div>
        <div style={{ fontSize: 12.5, color: "#5a6478", lineHeight: 1.6, marginBottom: 6 }}>{t("rasi.slowPlanets")}</div>
        {p.slow.map((s, i) => (
          <div key={i} style={{ padding: "11px 0", borderTop: "1px solid #f6efe6" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#1f2d4d" }}>{tPlanet(s.ta)} — {tRashi(s.rashi)} <span style={{ fontWeight: 500, color: "#5a6478" }}>({t("house.n", { n: s.house })})</span></div>
              <span style={{ ...chip, flexShrink: 0, background: s.effect === "good" ? "#e6f5e8" : "#fdecea", color: s.effect === "good" ? "#1e7d32" : "#d32f2f" }}>{s.effect === "good" ? t("rasi.effect.good") : t("rasi.mood.caution")}</span>
            </div>
            <div style={{ fontSize: 12, color: "#5a6478", marginTop: 2 }}>{dShort(s.from)} – {dShort(s.to)}</div>
            <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.65, marginTop: 4 }}>{pr(s.desc || s.theme)}</div>
            {s.sadeSati?.active && <span style={{ ...chip, marginTop: 6, background: "#fdecea", color: "#d32f2f" }}>{s.sadeSati.isEzharai ? t("rasi.ezharai") + " — " : ""}{s.sadeSati.phase}{s.sadeSati.stage ? ` (${s.sadeSati.stage})` : ""}</span>}
          </div>
        ))}
      </div>
    </>);
  }
  const isWeek = p.period === "week";
  const share = () => onShare(`${p.rashi} ராசி — ${isWeek ? "வார" : "மாத"} பலன்`, [
    `${p.rashi} ராசி — ${dShort(p.from)} முதல் ${dShort(p.to)} வரை`,
    `நல்ல நாட்கள்: ${p.counts.good || 0} · கவனம்: ${p.counts.caution || 0}`,
    p.bestDays.length ? `சிறந்த நாட்கள்: ${p.bestDays.slice(0, 8).map(dShort).join(", ")}` : "",
    p.chandrashtama.length ? `சந்திராஷ்டமம்: ${p.chandrashtama.map(dShort).join(", ")}` : "",
    "— ஜோதிட நிபுணர்",
  ].filter(Boolean).join("\n"), { format: "status", title: `${p.rashi} ராசி — ${isWeek ? "வார" : "மாத"} பலன்`, subtitle: `${dShort(p.from)} – ${dShort(p.to)}`,
    headline: `நல்ல நாட்கள் ${p.counts.good || 0} · கவனம் ${p.counts.caution || 0}`, headlineTone: (p.counts.good || 0) >= (p.counts.caution || 0) ? "good" : "",
    rows: [
      p.bestDays.length ? { label: "சிறந்த நாட்கள்", value: p.bestDays.slice(0, 8).map(dShort).join(", "), tone: "good" } : null,
      p.chandrashtama.length ? { label: "சந்திராஷ்டமம்", value: p.chandrashtama.map(dShort).join(", "), tone: "bad" } : null,
    ].filter(Boolean) });
  return (<>
    <div data-period={p.period} style={card}>
      <div style={secTitle}>{t(isWeek ? "rasi.weekTitle" : "rasi.monthTitle", { rashi: tRashi(p.rashi) })}</div>
      <div style={{ fontSize: 12.5, color: "#5a6478", marginBottom: 10 }}>{t("rasi.range", { from: dShort(p.from), to: dShort(p.to) })}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[["good", "rasi.goodDays"], ["neutral", "rasi.mood.neutral"], ["caution", "rasi.mood.caution"]].map(([k, lk]) => (
          <div key={k} style={{ background: MOOD[k].bg, borderRadius: 12, padding: "10px 6px", textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: MOOD[k].c, lineHeight: 1.2 }}>{p.counts[k] || 0}</div>
            <div style={{ fontSize: 11.5, color: "#3b4a66" }}>{t(lk)}</div>
          </div>
        ))}
      </div>
      {p.chandrashtama.length > 0 && (
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 12, fontSize: 13, color: "#d32f2f", lineHeight: 1.6 }}>
          <TriangleAlert size={16} style={{ flexShrink: 0, marginTop: 3 }} />
          <span><b>{t("pan.chandrashtama")}:</b> {t("rasi.chandrashtamaDates", { dates: p.chandrashtama.map((x) => `${dShort(x)} (${tWeekday(dWeek(x))})`).join(", ") })}</span>
        </div>
      )}
    </div>

    {isWeek ? (
      <div style={card}>
        <div style={secTitle}>{t("rasi.dayByDay")}</div>
        {p.days.map((x, i) => (
          <div key={x.iso} data-pday style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? "1px solid #f6efe6" : "none" }}>
            <div style={{ width: 92, flexShrink: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1f2d4d" }}>{tWeekday(dWeek(x.iso))}</div>
              <div style={{ fontSize: 12, color: "#5a6478" }}>{dShort(x.iso)}</div>
            </div>
            <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, color: "#3b4a66", lineHeight: 1.5 }}>{t("rasi.planetInRashi", { planet: tPlanet("சந்திரன்"), rashi: tRashi(x.moonRashi) })}{x.moonHouse ? ` (${t("house.n", { n: x.moonHouse })})` : ""}</div>
            <span style={{ ...chip, flexShrink: 0, background: x.chandrashtama ? "#fdecea" : MOOD[x.mood].bg, color: x.chandrashtama ? "#d32f2f" : MOOD[x.mood].c }}>{x.chandrashtama ? t("pan.chandrashtama") : moodLabel(t, x.mood)}</span>
          </div>
        ))}
      </div>
    ) : (
      <div style={card}>
        <div style={secTitle}>{t("rasi.bestDays")}</div>
        {p.bestDays.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{p.bestDays.map((x) => <span key={x} data-best style={{ ...chip, background: "#e6f5e8", color: "#1e7d32" }}>{dShort(x)} {tWeekday(dWeek(x)).slice(0, 2)}</span>)}</div>
        ) : <div style={{ fontSize: 13, color: "#5a6478" }}>{t("rasi.noBestDays")}</div>}
      </div>
    )}

    <div style={card}>
      <div style={secTitle}>{t("rasi.currentPlanets")}</div>
      <PlanetRows rows={p.planets} />
    </div>
    {p.ingresses.length > 0 && (
      <div style={card}>
        <div style={secTitle}>{t(isWeek ? "rasi.weekChanges" : "rasi.periodChanges")}</div>
        <PlanetRows rows={p.ingresses} dated />
      </div>
    )}
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
      <button data-share onClick={share} style={{ padding: "12px 0", borderRadius: 14, border: "1.5px solid #f6c99c", background: "#ffffff", color: "#f07a1f", fontSize: 13.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Share2 size={16} /> {t("common.share")}</button>
      <button onClick={() => onNav("daily")} style={{ padding: "12px 0", borderRadius: 14, border: "1px solid #f07a1f", background: "#f07a1f", color: "#ffffff", fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>{t("rasi.personal")}</button>
    </div>
  </>);
}

// ═══════════════════════════════════════════════════════════════════
// பண்டிகைகள் — ஓர் ஆண்டின் தமிழ்ப் பண்டிகைகள் (server கணக்கு; சரிபார்க்கப்பட்ட விதிகள்)
// ═══════════════════════════════════════════════════════════════════
// விரத நாட்களின் வடிகட்டி — key (காட்சிப் பெயர் t("vk."+k) வழியே)
const VRATHAM_KINDS = ["all", "amavasai", "pournami", "ekadashi", "pradosham", "chaturthi", "sankatahara", "krittikai", "sivaratri"];

export function FestivalsScreen({ fetchFestivals, fetchVratham, onNav, onOpenDate }) {
  const { t, tList, tWeekday, tFestival } = useLang();
  const [year, setYear] = useState(new Date().getFullYear());
  const [mode, setMode] = useState("festivals"); // festivals | vratham
  const [kind, setKind] = useState("all");
  const [list, setList] = useState(null);
  const [err, setErr] = useState(false);
  const [vr, setVr] = useState(null);
  const [vrErr, setVrErr] = useState(false);
  useEffect(() => {
    let alive = true; setList(null); setErr(false);
    fetchFestivals(year).then((r) => { if (alive) setList(r); }).catch(() => { if (alive) setErr(true); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);
  useEffect(() => {
    if (mode !== "vratham" || !fetchVratham) return undefined;
    let alive = true; setVr(null); setVrErr(false);
    fetchVratham(year).then((r) => { if (alive) setVr(r); }).catch(() => { if (alive) setVrErr(true); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, mode]);
  const todayIso = isoOffset(0);
  const next = list ? list.find((f) => f.iso >= todayIso) : null;
  const yearBtn = { width: 40, height: 40, borderRadius: "50%", border: "1px solid #efe4d6", background: "#ffffff", color: "#f07a1f", cursor: "pointer", display: "grid", placeItems: "center" };
  const seg = (on) => ({ flex: 1, minHeight: 40, borderRadius: 999, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: 700, background: on ? "#f07a1f" : "transparent", color: on ? "#ffffff" : "#3b4a66" });
  const chip = (on) => ({ flexShrink: 0, minHeight: 36, padding: "0 14px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", border: on ? "1px solid #f07a1f" : "1px solid #efe4d6", background: on ? "#fff7ec" : "#ffffff", color: on ? "#f07a1f" : "#3b4a66" });
  const dateBox = (iso, strong) => (
    <span style={{ width: 54, flexShrink: 0, textAlign: "center", background: strong ? "#f07a1f" : "#faf6f0", color: strong ? "#ffffff" : "#f07a1f", borderRadius: 12, padding: "6px 0" }}>
      <span style={{ display: "block", fontSize: 17, fontWeight: 800, lineHeight: 1.2 }}>{new Date(iso + "T00:00:00").getDate()}</span>
      <span style={{ display: "block", fontSize: 11 }}>{new Date(iso + "T00:00:00").toLocaleDateString("ta-IN", { month: "long" })}</span>
    </span>
  );
  const rowBtn = (first, past) => ({ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", cursor: "pointer", padding: "11px 0", fontFamily: "inherit",
    background: "none", borderLeft: "none", borderRight: "none", borderBottom: "none", borderTop: first ? "none" : "1px solid #f6efe6", opacity: past ? 0.55 : 1 });
  // விரத நாட்கள்: வகைப்படி வடிகட்டி, மாதவாரியாகக் குழுவாக்கு
  const vrItems = vr ? vr.filter((v) => kind === "all" || v.key === kind) : [];
  const vrNext = vrItems.find((v) => v.date >= todayIso) || null;
  // "எல்லாம்" = மாதவாரி அட்டைகள்; ஒரே வகை = ஒரே பட்டியல் (மாதத்துக்கு ஓரிரு வரிகளே வரும்).
  const vrMonths = [];
  for (const v of vrItems) {
    const m = kind === "all" ? Number(v.date.slice(5, 7)) - 1 : -1;
    if (!vrMonths.length || vrMonths[vrMonths.length - 1].m !== m) vrMonths.push({ m, items: [] });
    vrMonths[vrMonths.length - 1].items.push(v);
  }
  return (
    <div style={page}>
      <div style={wrap}>
        <Back onBack={() => onNav("home")} text={t("common.back")} />
        <h2 style={h2}>{t("fest.title")}</h2>
        <p style={sub}>{t("fest.sub")}</p>
        {fetchVratham && (
          <div data-fest-mode style={{ display: "flex", gap: 4, padding: 4, borderRadius: 999, background: "#faf6f0", marginBottom: 12 }}>
            <button data-mode="festivals" style={seg(mode === "festivals")} onClick={() => setMode("festivals")}>{t("fest.festivals")}</button>
            <button data-mode="vratham" style={seg(mode === "vratham")} onClick={() => setMode("vratham")}>{t("fest.vrathams")}</button>
          </div>
        )}
        <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fdf9f3", margin: "0 -4px 12px", padding: "4px 4px 6px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button data-year-prev aria-label={t("fest.prevYear")} style={yearBtn} onClick={() => setYear((y) => y - 1)}><ChevronLeft size={20} /></button>
          <div data-year style={{ fontSize: 20, fontWeight: 800, color: "#1b3a6b" }}>{year}</div>
          <button data-year-next aria-label={t("fest.nextYear")} style={yearBtn} onClick={() => setYear((y) => y + 1)}><ChevronRight size={20} /></button>
        </div>

        {mode === "festivals" && (
          <>
            {err && <div style={{ ...card, textAlign: "center", color: "#d32f2f", fontSize: 13 }}>{t("err.fetchList")}</div>}
            {!err && list === null && <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13 }}>{t("common.computing")}</div>}
            {list && (
              <div style={{ ...card, padding: "4px 14px" }}>
                {list.map((f, i) => {
                  const isNext = next && f === next;
                  return (
                    <button key={f.iso + f.name} data-festival onClick={() => onOpenDate(f.iso)} style={rowBtn(i === 0, f.iso < todayIso)}>
                      {dateBox(f.iso, isNext)}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: "#1f2d4d", lineHeight: 1.4 }}>{tFestival(f.name)}</span>
                        <span style={{ display: "block", fontSize: 12, color: "#5a6478", lineHeight: 1.5 }}>{tWeekday(dWeek(f.iso))} · {f.tamil}{isNext ? ` · ${t("fest.next")}` : ""}</span>
                      </span>
                      <ChevronRight size={16} color="#9aa0ad" style={{ flexShrink: 0 }} />
                    </button>
                  );
                })}
              </div>
            )}
            <p style={note}>{t("fest.note")}</p>
          </>
        )}

        {mode === "vratham" && (
          <>
            <div data-vratham-kinds style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {VRATHAM_KINDS.map((k) => (
                <button key={k} data-vkind={k} style={chip(kind === k)} onClick={() => setKind(k)}>{t("vk." + k)}</button>
              ))}
            </div>
            {vrErr && <div style={{ ...card, textAlign: "center", color: "#d32f2f", fontSize: 13 }}>{t("err.fetchList")}</div>}
            {!vrErr && vr === null && <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13 }}>{t("common.computing")}</div>}
            {vr && vrItems.length === 0 && <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13 }}>{t("fest.emptyYear")}</div>}
            {vrMonths.map((g) => (
              <div key={g.m} data-vratham-month style={{ ...card, padding: g.m < 0 ? "4px 14px" : "10px 14px 4px" }}>
                {g.m >= 0 && <div style={{ fontSize: 13, fontWeight: 700, color: "#c2580c", paddingBottom: 4 }}>{tList("months")[g.m]}</div>}
                {g.items.map((v, i) => {
                  const isNext = vrNext === v;
                  const extra = [v.paksha, v.note].filter(Boolean).join(" · ");
                  return (
                    <button key={v.date + v.key} data-vratham={v.key} onClick={() => onOpenDate(v.date)} style={rowBtn(i === 0, v.date < todayIso)}>
                      {dateBox(v.date, isNext)}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: "#1f2d4d", lineHeight: 1.4 }}>{tFestival(v.name)}</span>
                        <span style={{ display: "block", fontSize: 12, color: "#5a6478", lineHeight: 1.5 }}>{tWeekday(dWeek(v.date))}{extra ? ` · ${extra}` : ""}{isNext ? ` · ${t("fest.next")}` : ""}</span>
                      </span>
                      <ChevronRight size={16} color="#9aa0ad" style={{ flexShrink: 0 }} />
                    </button>
                  );
                })}
              </div>
            ))}
            <p style={note}>{t("fest.note")}</p>
          </>
        )}
      </div>
      <BottomNav active="" onNav={onNav} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// நவகிரக வழிபாடு — மந்திரம், கோயில், ரத்தினம், தானம் (engine பரிகார அட்டவணை)
// ═══════════════════════════════════════════════════════════════════
export function NavagrahaScreen({ fetchNavagraha, onNav, onBack }) {
  const { lang, t, tPlanet, tWeekday, tGem, tColor, tDir } = useLang();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchNavagraha().then((r) => { if (alive) setData(r); }).catch(() => { if (alive) setErr(true); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const wd = new Date().getDay();
  const today = data?.weekdays?.[wd];
  return (
    <div style={page}>
      <div style={wrap}>
        <Back onBack={() => (onBack ? onBack() : onNav("home"))} text={t("common.back")} />
        <h2 style={h2}>{t("svc.navagraha.t")}</h2>
        <p style={sub}>{t("navag.sub")}</p>
        {err && <div style={{ ...card, textAlign: "center", color: "#d32f2f", fontSize: 13 }}>{t("err.fetchInfo")}</div>}
        {!err && !data && <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13 }}>{t("common.loading")}</div>}
        {today && (
          <div data-today-worship style={{ ...card, background: "#fff3e3", border: "none", boxShadow: "none" }}>
            <div style={{ fontSize: 12.5, color: "#c2580c", marginBottom: 2 }}>{t("navag.today", { day: lang === "ta" ? kizhamai(dWeek(isoOffset(0))) : tWeekday(dWeek(isoOffset(0))), lord: tPlanet(today.lord) })}</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#1f2d4d", lineHeight: 1.5 }}>{today.deity}</div>
            <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginTop: 4 }}>{today.remedy}</div>
            <div style={{ fontSize: 12.5, color: "#5a6478", lineHeight: 1.6, marginTop: 4 }}>{t("common.donate")}: {today.donate}</div>
          </div>
        )}
        {data && data.planets.map((g) => {
          const on = open === g.ta;
          return (
            <div key={g.ta} style={{ ...card, padding: 0, overflow: "hidden" }}>
              <button data-graha={g.ta} onClick={() => setOpen(on ? null : g.ta)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer", padding: "14px 16px" }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: "#1b3a6b" }}>{tPlanet(g.ta)}</span>
                  <span style={{ display: "block", fontSize: 12, color: "#5a6478" }}>{lang === "ta" ? kizhamai(g.day) : tWeekday(g.day)} · {tGem(g.gem)}</span>
                </span>
                <ChevronRight size={18} color="#9aa0ad" style={{ flexShrink: 0, transform: on ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
              </button>
              {on && (
                <div data-graha-detail style={{ padding: "0 16px 14px" }}>
                  <div style={{ background: "#fffcf7", borderRadius: 12, padding: "10px 12px", fontSize: 14, fontWeight: 700, color: "#1f2d4d", lineHeight: 1.7, marginBottom: 6 }}>{g.mantra}
                    <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#5a6478" }}>{g.mantraCount}</span>
                  </div>
                  {[[t("navag.temple"), g.temple], [t("common.gem"), g.gem ? tGem(g.gem) : null], [t("navag.metal"), g.metal], [t("navag.color"), g.color ? tColor(g.color) : null], [t("navag.flower"), g.flower], [t("common.donate"), g.donate], [t("navag.food"), g.food], [t("navag.direction"), g.direction ? tDir(g.direction) : null]].filter(([, v]) => v).map(([k, v], i) => (
                    <div key={k} style={{ display: "flex", gap: 12, padding: "7px 0", borderTop: i ? "1px solid #f6efe6" : "none", fontSize: 13, lineHeight: 1.6 }}>
                      <span style={{ width: 76, flexShrink: 0, color: "#5a6478" }}>{k}</span>
                      <span style={{ color: "#1f2d4d" }}>{v}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <p style={note}>{t("navag.note")}</p>
      </div>
      <BottomNav active="" onNav={onNav} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// எண் கணிதம் — பிறவி எண், விதி எண், பெயர் எண்
// ═══════════════════════════════════════════════════════════════════
const fmtDob = (raw) => { const d = raw.replace(/\D/g, "").slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join("."); };

export function NumerologyScreen({ defaultDob = "", onNav }) {
  const { t } = useLang();
  const [dob, setDob] = useState(defaultDob);
  const [name, setName] = useState("");
  const n = numerologyOf(dob, name);
  const rows = [
    [t("num.birth"), t("num.birthHow"), n.birth],
    [t("num.destiny"), t("num.destinyHow"), n.destiny],
    [t("num.name"), n.nameTotal ? t("num.nameHowTotal", { total: n.nameTotal }) : t("num.nameHow"), n.name],
  ];
  return (
    <div style={page}>
      <div style={wrap}>
        <Back onBack={() => onNav("home")} text={t("common.back")} />
        <h2 style={h2}>{t("svc.numerology.t")}</h2>
        <p style={sub}>{t("num.sub")}</p>
        <div style={card}>
          <label style={label}>{t("ob.dob.title")}</label>
          <input style={{ ...input, letterSpacing: 2, fontFamily: "monospace", marginBottom: 14 }} inputMode="numeric" maxLength={10} placeholder={t("form.dobHint")}
            value={dob} onChange={(e) => setDob(fmtDob(e.target.value))} />
          <label style={label}>{t("num.nameLabel")}</label>
          <input style={input} placeholder={t("num.namePlaceholder", { ex: "KUMAR" })} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        {rows.filter(([, , v]) => v != null).map(([title, how, v]) => {
          const info = NUMBER_INFO[v];
          if (!info) return null;   // 0 / வரம்புக்கு வெளியே → crash தடுப்பு
          return (
            <div key={title} data-num={title} style={card}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
                <span style={{ width: 52, height: 52, borderRadius: 16, background: "#fff7ec", color: "#f07a1f", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 800, flexShrink: 0 }}>{v}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#1b3a6b" }}>{title}</div>
                  <div style={{ fontSize: 12, color: "#5a6478", lineHeight: 1.5 }}>{how}</div>
                </div>
              </div>
              <span style={{ ...chip, background: "#fff3e3", color: "#c2580c", marginBottom: 8 }}>{info.planet} · {info.title}</span>
              <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7 }}>{info.text}</div>
            </div>
          );
        })}
        {n.birth == null && n.name == null && (
          <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13, lineHeight: 1.7 }}>{t("num.empty")}</div>
        )}
      </div>
      <BottomNav active="" onNav={onNav} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// குழந்தை பெயர் எழுத்துக்கள் — நட்சத்திர பாதப்படி
// ═══════════════════════════════════════════════════════════════════
// பெயர் நடை: n = நவீனம், c = நடுத்தரம், t = பாரம்பரியம் (names-data.js) — காட்சிப் பெயர் t("names.*") வழியே
const NAME_STYLES = [["n", "names.modern"], ["c", "names.middle"], ["t", "names.traditional"]];
// தமிழில் ஒரே எழுத்து பல ஒலிகளைக் குறிக்கும் (கா — கார்த்திக், காயத்ரி; பா — பாண்டியன், பாரதி). அந்த எழுத்தில் தொடங்கும்
// எல்லாப் பெயர்களும் காட்டப்படும்: பாதத்துக்கு உரிய ஒலியின் பெயர்கள் முதலில், பின் அதே எழுத்தின் மற்ற ஒலிகளுடையவை.
// "ஸ" என்று தொடங்கும் பெயர்கள் ஸ-வரிசை எழுத்துகளில் மட்டும்.
const RELATED_SOUNDS = {};
for (const fam of SOUND_FAMILIES) for (const s of fam) RELATED_SOUNDS[s] = fam.filter((x) => x !== s);
const namesOf = (sound, g, style, letter = "") => {
  const pick = (s) => { const v = NAMES_BY_SOUND[s]?.[g]; if (!v) return []; return style === "all" ? [...v.n, ...v.c, ...v.t] : (v[style] || []); };
  const own = pick(sound), rel = RELATED_SOUNDS[sound];
  if (!rel) return own;
  const seen = new Set(own), out = [...own], sLetter = letter.startsWith("ஸ");
  for (const s of rel) for (const n of pick(s)) if (!seen.has(n) && (sLetter || !n.startsWith("ஸ"))) { seen.add(n); out.push(n); }
  return out;
};

export function NameLettersScreen({ nakshatras, defaultNak = 0, defaultPada = null, onNav, pdf = null }) {
  const { t, tNak } = useLang();
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfErr, setPdfErr] = useState(false);
  const [nak, setNak] = useState(defaultNak >= 0 ? defaultNak : 0);
  const [pada, setPada] = useState(defaultPada || 1);
  const [style, setStyle] = useState("all");
  const syl = NAME_SYLLABLES[nak] || [];
  const cur = syl[pada - 1] || syl[0] || ["", ""];
  const total = namesOf(cur[1], "m", "all", cur[0]).length + namesOf(cur[1], "f", "all", cur[0]).length;
  const nameChip = { fontSize: 13.5, fontWeight: 600, color: "#1f2d4d", background: "#fdf9f3", border: "1px solid #efe4d6", borderRadius: 999, padding: "6px 12px", lineHeight: 1.4 };
  const styleChip = (on) => ({ flexShrink: 0, minHeight: 36, padding: "0 14px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", border: on ? "1px solid #f07a1f" : "1px solid #efe4d6", background: on ? "#fff7ec" : "#ffffff", color: on ? "#f07a1f" : "#3b4a66" });
  // ஒரு பாலினத்தின் பெயர்கள்: "எல்லாம்" எனில் நடைவாரியாகத் துணைத் தலைப்புடன்; ஒரு நடை எனில் அது மட்டும்.
  const group = (title, g, attr) => {
    const parts = (style === "all" ? NAME_STYLES : NAME_STYLES.filter(([k]) => k === style)).map(([k, label]) => [k, label, namesOf(cur[1], g, k, cur[0])]).filter(([, , list]) => list.length);
    const count = parts.reduce((a, [, , l]) => a + l.length, 0);
    return (
      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1b3a6b", marginBottom: 8 }}>{title}{count ? ` (${count})` : ""}</div>
        {parts.length ? parts.map(([k, label, list]) => (
          <div key={k} {...{ [attr]: k }} style={{ marginBottom: 10 }}>
            {style === "all" && <div style={{ fontSize: 12, fontWeight: 700, color: "#c2580c", marginBottom: 6 }}>{t(label)}</div>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {list.map((n) => <span key={n} data-name style={nameChip}>{n}</span>)}
            </div>
          </div>
        )) : <div style={{ fontSize: 13, color: "#5a6478" }}>{t("names.styleEmpty")}</div>}
      </div>
    );
  };
  return (
    <div style={page}>
      <div style={wrap}>
        <Back onBack={() => onNav("home")} text={t("common.back")} />
        <h2 style={h2}>{t("svc.names.t")}</h2>
        <p style={sub}>{t("names.sub")}</p>
        <div style={card}>
          <label style={label}>{t("names.nakLabel")}</label>
          <select data-nak value={nak} onChange={(e) => { setNak(Number(e.target.value)); setPada(1); }} style={{ ...input, cursor: "pointer" }}>
            {nakshatras.map((n, i) => <option key={i} value={i}>{tNak(n)}</option>)}
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
          {syl.map(([ta, en], i) => {
            const mine = defaultPada === i + 1 && nak === defaultNak;
            const on = pada === i + 1;
            const ex = namesOf(en, "m", "all", ta)[0] || namesOf(en, "f", "all", ta)[0];
            return (
              <button key={i} data-pada={i + 1} aria-pressed={on} onClick={() => setPada(i + 1)}
                style={{ ...card, marginBottom: 0, textAlign: "center", cursor: "pointer", fontFamily: "inherit", border: on ? "1.5px solid #f07a1f" : card.border, background: on ? "#fff7ec" : "#ffffff" }}>
                <div style={{ fontSize: 12, color: "#5a6478" }}>{t("names.pada", { n: i + 1 })}{mine ? ` · ${t("names.mine")}` : ""}</div>
                <div style={{ fontSize: 30, fontWeight: 800, color: "#1b3a6b", lineHeight: 1.4 }}>{ta}</div>
                <div data-pada-example style={{ fontSize: 12.5, color: "#c2580c", minHeight: 19 }}>{ex ? t("names.eg", { ex }) : ""}</div>
              </button>
            );
          })}
        </div>
        <div data-names-card style={card}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1b3a6b" }}>{t("names.forLetter", { letter: cur[0] })}{total ? ` (${total})` : ""}</div>
          {total > 0 ? (
            <>
              <div data-name-styles style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                <button data-name-style="all" style={styleChip(style === "all")} onClick={() => setStyle("all")}>{t("vk.all")}</button>
                {NAME_STYLES.map(([k, label]) => <button key={k} data-name-style={k} style={styleChip(style === k)} onClick={() => setStyle(k)}>{t(label)}</button>)}
              </div>
              {group(t("names.boy"), "m", "data-names-m")}
              {group(t("names.girl"), "f", "data-names-f")}
            </>
          ) : (
            <div data-names-empty style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginTop: 8 }}>
              {t("names.empty")}
            </div>
          )}
        </div>
        {pdf && (
          // பெயர் அறிக்கை PDF (2026-12-05): இந்த எழுத்தின் பெயர்கள் + பெயர் சூட்டல் நல்ல நாட்கள் (சேவையகம்) — கட்டணம் App-இல்
          <div data-names-pdf-card style={card}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#1b3a6b" }}>{t("names.pdfT")}</div>
            <div style={{ fontSize: 13, color: "#3b4a66", lineHeight: 1.7, marginTop: 4 }}>{t("names.pdfD")}</div>
            <button data-names-pdf disabled={pdfBusy} onClick={async () => {
              setPdfBusy(true); setPdfErr(false);
              const pick = (g) => Object.fromEntries(NAME_STYLES.map(([k]) => [k, namesOf(cur[1], g, k, cur[0])]));
              try { await pdf.onRun(nak, pada, { letter: cur[0], m: pick("m"), f: pick("f") }); } catch (_) { setPdfErr(true); } finally { setPdfBusy(false); }
            }} style={{ marginTop: 10, width: "100%", minHeight: 44, borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 700, color: "#fff", background: "linear-gradient(135deg,#f58a45,#e8641a)", opacity: pdfBusy ? 0.7 : 1 }}>
              {pdfBusy ? t("common.loading") : pdf.label}
            </button>
            {pdfErr && <div data-names-pdf-error style={{ fontSize: 12.5, color: "#c0564f", marginTop: 8 }}>{t("common.fetchFail")}</div>}
          </div>
        )}
        <div style={{ ...card, display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, color: "#3b4a66", lineHeight: 1.7 }}>
          <CircleCheck size={18} color="#1e7d32" style={{ flexShrink: 0, marginTop: 3 }} />
          <span>{t("names.hint")}</span>
        </div>
        <p style={note}>{t("names.note")}</p>
      </div>
      <BottomNav active="" onNav={onNav} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// ராசி & நட்சத்திரம் கண்டறி — பிறந்த தேதி (+ நேரம் விருப்பம்) + இடம் → சந்திர ராசி, நட்சத்திரம், பாதம், அதிபதி, தெய்வம்,
// கணம்/யோனி/நாடி/ரஜ்ஜு; நேரம் தெரியாவிட்டால் அன்றைய நாளில் வரக்கூடிய எல்லா சாத்தியங்களும் (நேர்மையான வரம்பு). பொதுக் கருவி —
// ஜாதகம் கணக்கிடப்படுவதில்லை, சேமிக்கப்படுவதில்லை; கணக்கு சாதனத்திலேயே (almanac). 2026-12-03 (போட்டி ஒப்பீடு: Rashi & Nakshatra finder)
// ═══════════════════════════════════════════════════════════════════
const dobISOOf = (dob) => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(dob); if (!m) return null; const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 && +m[3] >= 1900 && +m[3] <= 2100 ? `${m[3]}-${m[2]}-${m[1]}` : null; };
// IANA மண்டலப் பெயர் → அந்த நாளின் UTC வேறுபாடு (மணி). இந்தியா / பெயர் இல்லை → 5.5
const zoneOffsetHours = (zone, dobISO) => {
  if (!zone) return 5.5;
  try {
    const d = new Date(`${dobISO}T12:00:00Z`);
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d);
    const g = (k) => Number(parts.find((x) => x.type === k).value);
    const asUTC = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"));
    return Math.round(((asUTC - d.getTime()) / 3600000) * 4) / 4;
  } catch (_) { return 5.5; }
};
export function RashiFinderScreen({ onNav, guessZone = () => "" }) {
  const { t, tRashi, tNak, tPlanet } = useLang();
  const [dob, setDob] = useState("");
  const [hh, setHh] = useState(""); const [mm, setMm] = useState(""); const [ampm, setAmpm] = useState("am");
  const [noTime, setNoTime] = useState(false);
  const [place, setPlace] = useState(""); const [sel, setSel] = useState(null); // {label, lat, lon, cc}
  const [results, setResults] = useState([]); const [open, setOpen] = useState(false);
  useEffect(() => {
    if (sel && sel.label === place) { setResults([]); return; }
    if (place.trim().length < 3) { setResults([]); return; }
    let alive = true;
    const id = setTimeout(async () => { let r = []; try { r = (await searchPlacesOSM(place)) || []; } catch (_) { r = []; } if (alive) { setResults(r.slice(0, 5)); setOpen(true); } }, 450);
    return () => { alive = false; clearTimeout(id); };
  }, [place, sel]);
  const dobISO = dobISOOf(dob);
  const h24 = (() => { if (noTime) return null; const H = Number(hh), M = Number(mm); if (!hh || !mm || !Number.isInteger(H) || !Number.isInteger(M) || H < 1 || H > 12 || M < 0 || M > 59) return null; const x = ampm === "pm" ? (H % 12) + 12 : H % 12; return `${String(x).padStart(2, "0")}:${String(M).padStart(2, "0")}`; })();
  const geo = sel ? { lat: sel.lat, lon: sel.lon, cc: sel.cc } : (() => { const g = geocodeCity(place); return { lat: g.lat, lon: g.lon, cc: "in" }; })();
  const out = (() => {
    if (!dobISO || (!noTime && !h24)) return null;
    try {
      const tz = geo.cc && geo.cc !== "in" ? zoneOffsetHours(guessZone(geo.cc, geo.lat, geo.lon), dobISO) : 5.5;
      const one = (tm) => { const h = generateHoroscope(dobISO, tm, geo.lat, geo.lon, true, "lahiri", tz); const m = h.placements[1]; return { rashi: m.rashi, nakIdx: m.nakIdx, nak: m.nakshatraTa, pada: m.pada, lagna: h.lagnaName, sun: h.sunSign, tithi: h.tithi }; };
      if (!noTime) return { known: true, list: [one(h24)] };
      const seen = new Map();
      for (const tm of ["00:00", "06:00", "12:00", "18:00", "23:59"]) { const r = one(tm); const k = `${r.nak}|${r.pada}`; if (!seen.has(k)) seen.set(k, r); }
      return { known: false, list: [...seen.values()] };
    } catch (_) { return null; }
  })();
  const line = { fontSize: 13.5, color: "#3b4a66", lineHeight: 1.7 };
  const big = { fontSize: 22, fontWeight: 800, color: "#c2580c", lineHeight: 1.3 };
  const tag = { ...chip, background: "#fff3e3", color: "#c2580c", marginRight: 6, marginBottom: 6 };
  const timeBtn = (on) => ({ minHeight: 40, padding: "6px 14px", borderRadius: 999, border: `1px solid ${on ? "#f07a1f" : "#efe4d6"}`, background: on ? "#f07a1f" : "#fff", color: on ? "#fff" : "#f07a1f", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
  return (
    <div style={page}>
      <div style={wrap}>
        <Back onBack={() => onNav("home")} text={t("common.back")} />
        <h2 style={h2}>{t("svc.rashifinder.t")}</h2>
        <p style={sub}>{t("rf.sub")}</p>
        <div style={card}>
          <label style={label}>{t("ob.dob.title")}</label>
          <input data-rf-dob style={{ ...input, letterSpacing: 2, marginBottom: 14, fontVariantNumeric: "tabular-nums" }} inputMode="numeric" maxLength={10} placeholder={t("form.dobHint")} value={dob} onChange={(e) => setDob(fmtDob(e.target.value))} />
          <label style={label}>{t("ob.time.title")}</label>
          {!noTime && (
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
              <input data-rf-hh style={{ ...input, width: 76, textAlign: "center" }} inputMode="numeric" maxLength={2} placeholder={t("ob.time.hour")} value={hh} onChange={(e) => setHh(e.target.value.replace(/\D/g, "").slice(0, 2))} />
              <span style={{ color: "#9aa0ad" }}>:</span>
              <input data-rf-mm style={{ ...input, width: 76, textAlign: "center" }} inputMode="numeric" maxLength={2} placeholder={t("ob.time.minute")} value={mm} onChange={(e) => setMm(e.target.value.replace(/\D/g, "").slice(0, 2))} />
              <button type="button" style={timeBtn(ampm === "am")} onClick={() => setAmpm("am")}>{t("ob.time.am")}</button>
              <button type="button" style={timeBtn(ampm === "pm")} onClick={() => setAmpm("pm")}>{t("ob.time.pm")}</button>
            </div>
          )}
          <button type="button" data-rf-notime aria-pressed={noTime} style={{ ...timeBtn(noTime), marginBottom: 14 }} onClick={() => setNoTime((v) => !v)}>{noTime ? t("rf.noTimeOn") : t("rf.noTime")}</button>
          <label style={label}>{t("rf.place")}</label>
          <div style={{ position: "relative" }}>
            <input data-rf-place style={input} placeholder={t("rf.placePh")} value={place} onChange={(e) => { setPlace(e.target.value); setSel(null); }} onFocus={() => results.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
            {open && results.length > 0 && (
              <div style={{ position: "absolute", left: 0, right: 0, top: "100%", zIndex: 5, background: "#fff", border: "1px solid #efe4d6", borderRadius: 12, boxShadow: "0 10px 30px -12px rgba(27,58,107,0.25)", overflow: "hidden" }}>
                {results.map((r, i) => (
                  <div key={i} data-rf-result onMouseDown={() => { setSel({ label: r.shortLabel, lat: r.lat, lon: r.lon, cc: r.countryCode }); setPlace(r.shortLabel); setOpen(false); }} style={{ padding: "10px 14px", cursor: "pointer", fontSize: 13.5, color: "#1f2d4d", borderBottom: i < results.length - 1 ? "1px solid #f6efe6" : "none" }}>{r.shortLabel}</div>
                ))}
              </div>
            )}
          </div>
          <p style={{ ...note, textAlign: "left", marginTop: 6 }}>{sel ? sel.label : t("rf.placeNote")}</p>
        </div>

        {out && out.list.length > 0 ? (
          <div data-rf-result-card>
            {!out.known && <div style={{ ...card, background: "#fff7ec", borderColor: "#f4dcc0", fontSize: 13, color: "#c2580c", lineHeight: 1.6 }}>{out.list.length > 1 ? t("rf.either") : t("rf.noTimeSame")}</div>}
            {out.list.map((r, i) => {
              const prof = poruthamProfile(r.nakIdx) || {}; const lord = getNakshatraLord(r.nakIdx);
              return (
                <div key={i} data-rf-item style={card}>
                  <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 10 }}>
                    <span style={{ width: 56, height: 56, borderRadius: 16, background: "#fff7ec", color: "#f07a1f", display: "grid", placeItems: "center", fontSize: 24, fontWeight: 800, flexShrink: 0 }}>{RASHI_GLYPH[RASHIS.indexOf(r.rashi)] || ""}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, color: "#5a6478", fontWeight: 600 }}>{t("rf.moonRashi")}</div>
                      <div style={big}>{tRashi(r.rashi)}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: "#5a6478", fontWeight: 600 }}>{t("rf.nak")}</div>
                  <div style={{ ...big, fontSize: 19, color: "#1b3a6b", marginBottom: 8 }}>{tNak(r.nak)} · {t("rf.pada", { n: r.pada })}</div>
                  <div style={{ marginBottom: 6 }}>
                    <span style={tag}>{t("rf.lord")}: {tPlanet(lord.name)}</span>
                    <span style={tag}>{t("rf.deity")}: {NAK_DEITY[r.nakIdx] || "—"}</span>
                  </div>
                  <div style={line}>{t("int.ganam")}: {prof.ganam} · {t("int.yoni")}: {prof.yoni} · {t("int.nadi")}: {prof.nadi} · {t("int.rajju")}: {prof.rajju}</div>
                  <div style={line}>{t("rf.sunSign")}: {tRashi(r.sun)}{out.known ? ` · ${t("rf.lagna")}: ${tRashi(r.lagna)}` : ""} · {t("rf.tithi")}: {r.tithi}</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                    <button type="button" data-rf-names style={timeBtn(false)} onClick={() => onNav(`names:${r.nakIdx}:${r.pada}`)}>{t("rf.names")}<ChevronRight size={16} /></button>
                    <button type="button" data-rf-chart style={timeBtn(true)} onClick={() => onNav("newchart")}>{t("rf.chart")}<ChevronRight size={16} /></button>
                  </div>
                </div>
              );
            })}
            <p style={note}>{t("rf.calcNote")}</p>
          </div>
        ) : (
          <div style={{ ...card, textAlign: "center", color: "#5a6478", fontSize: 13, lineHeight: 1.7 }}>{t("rf.empty")}</div>
        )}
      </div>
      <BottomNav active="" onNav={onNav} />
    </div>
  );
}
