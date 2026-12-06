// ═══════════════════════════════════════════════════════════════════
// மனித ஜோதிடர் பாலம் — திரைகள் (2026-12-05). சேவையகம்: worker/src/bridge.js (Durable Object), அழைப்பு: api.js apiBridge/bridgeWsUrl.
//   BridgeScreen  — பயனர்: உண்மை ஜோதிடர் பட்டியல் · பணப்பை (நிரப்புதல் இணையதளத்தில் மட்டும்) · என் அமர்வுகள் (மதிப்பீடு/புகார்)
//   BridgeChat    — அமர்வு: WebSocket அரட்டை + குரல் (WebRTC; சிக்னல் அதே socket வழி), நிமிடக் கணக்கு, முடிவு, மதிப்பீடு
//   AstroDesk     — ஜோதிடர்: விண்ணப்பம் (Google கணக்கு) · இணைப்பில்/இல்லை · கோரிக்கைகள் · வருவாய்/பணம் எடுப்பு; நிர்வாகி: ஒப்புதல்/பணம்/புகார்
// AI உதவியாளரும் மனித ஜோதிடரும் தனித் தனி அடையாளம் — இங்கே "AI" இல்லை; எண் பரிமாற்றம் இல்லை (சேவையகம் மறைக்கும்).
// ═══════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, ChevronLeft, Star, Wallet, Mic, MicOff, PhoneOff, Phone, Send, ShieldCheck, Flag, MessageCircle, Power, UserRound, Clock3, BadgeCheck, CircleAlert } from "lucide-react";
import "./bridge.css";
import { useLang } from "../i18n/index.js";
import { apiBridge, bridgeWsUrl, apiCompute } from "../api.js";
import { chartSVGString } from "../report-render.js";

const rs = (p) => "₹" + (Math.round(Number(p) || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const pad = (n) => String(n).padStart(2, "0");
const clock = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const initials = (name) => (String(name || "").trim().split(/\s+/).map((w) => [...w][0] || "").join("").slice(0, 2)) || "•";
const HUES = ["#f07a1f", "#3e7bd6", "#2e7d5b", "#a63a63", "#7d5bd6", "#c0564f"];
const hue = (s) => HUES[[...String(s || "")].reduce((a, c) => a + c.codePointAt(0), 0) % HUES.length];
const errCode = (e) => String((e && e.message) || "error").replace(/^HTTP \d+$/, "error");

function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setN(Date.now()), ms); return () => clearInterval(id); }, [ms]); return n; }
function useDateFmt() {
  const { lang } = useLang();
  const loc = lang === "en" ? "en-IN" : lang === "hi" ? "hi-IN" : "ta-IN";
  return (ms) => { try { return new Date(ms).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" }); } catch (_) { return ""; } };
}

// ── WebSocket (ticket → இணைப்பு → மறு இணைப்பு; 25 வி ping) ──
function useBridgeSocket(sid, onEvent, firstTicket = "") {
  const firstRef = useRef(firstTicket);
  const wsRef = useRef(null), stopRef = useRef(false), cbRef = useRef(onEvent);
  cbRef.current = onEvent;
  const [conn, setConn] = useState("connecting");
  useEffect(() => {
    if (!sid) return undefined;
    stopRef.current = false;
    let timer = null, ping = null, tries = 0;
    const retry = () => { if (stopRef.current) return; tries += 1; timer = setTimeout(connect, Math.min(15000, 800 * 2 ** tries)); };
    async function connect() {
      if (stopRef.current) return;
      let ticket = firstRef.current; firstRef.current = ""; // start/accept தந்த ticket — முதல் இணைப்புக்கு மீண்டும் கேட்க வேண்டாம்
      try { if (!ticket) ({ ticket } = await apiBridge("ticket", { sid })); }
      catch (e) { if (stopRef.current) return; setConn("closed"); if (e && (e.status === 404 || e.status === 409)) { stopRef.current = true; cbRef.current({ t: "gone", code: errCode(e) }); return; } retry(); return; }
      if (stopRef.current) return; // திரையை விட்டுச் சென்றபின் வந்த ticket — இணைக்க வேண்டாம்
      let ws;
      try { ws = new WebSocket(bridgeWsUrl(ticket)); } catch (_) { retry(); return; }
      wsRef.current = ws;
      ws.onopen = () => { tries = 0; setConn("open"); ping = setInterval(() => { try { ws.send("ping"); } catch (_) { /* closed */ } }, 25000); };
      ws.onmessage = (e) => { if (e.data === "pong") return; let m = null; try { m = JSON.parse(e.data); } catch (_) { return; } if (m && m.t === "ended") stopRef.current = true; cbRef.current(m); };
      ws.onclose = () => { clearInterval(ping); setConn("closed"); retry(); };
      ws.onerror = () => { try { ws.close(); } catch (_) { /* ignore */ } };
    }
    connect();
    return () => { stopRef.current = true; clearTimeout(timer); clearInterval(ping); try { wsRef.current && wsRef.current.close(); } catch (_) { /* ignore */ } };
  }, [sid]);
  const send = useCallback((obj) => { const ws = wsRef.current; if (ws && ws.readyState === 1) { ws.send(JSON.stringify(obj)); return true; } return false; }, []);
  return { conn, send };
}

function Avatar({ name, size = 48 }) {
  return <span className="br-avatar" style={{ width: size, height: size, background: hue(name), fontSize: size * 0.38 }}>{initials(name)}</span>;
}
function Stars({ value, n, t }) {
  if (!n) return <span className="br-new">{t("br.newcomer")}</span>;
  return <span className="br-stars"><Star size={13} fill="#f2a81d" color="#f2a81d" /> {value} <small>({n})</small></span>;
}
function Top({ title, sub, onBack, right }) {
  return (
    <div className="br-top">
      <button className="br-back" data-back onClick={onBack} aria-label="back"><ChevronLeft size={20} /></button>
      <div className="br-top-t"><b>{title}</b>{sub && <small>{sub}</small>}</div>
      {right}
    </div>
  );
}
function Msg({ kind = "info", children }) { return <div className={`br-msg ${kind}`}>{children}</div>; }

// சேமித்த ஜாதகம் → பகிரும் பிறப்பு விவரம் (கைபேசி எண் இல்லை)
function shareOf(p) {
  if (!p || !p.dob) return null;
  let time = "";
  const m = String(p.tob || "").match(/^(\d{1,2}):(\d{2})/);
  if (m) { let h = Number(m[1]) % 12; if (p.ampm === "PM") h += 12; time = `${pad(h)}:${m[2]}`; }
  return { name: p.name || "", dob: p.dob, time, pob: p.pob || "", gender: p.gender || "", lat: p.pobLat ?? null, lon: p.pobLon ?? null, tz: p.pobTz || "" };
}

// ═══════ பயனர் பக்கம் ═══════
export default function BridgeScreen({ onBack, onOpen, profiles = [], pay = {}, onAstroDesk }) {
  const { t } = useLang();
  const fmtD = useDateFmt();
  const [st, setSt] = useState(null);
  const [list, setList] = useState(null);
  const [tab, setTab] = useState("list");
  const [err, setErr] = useState("");
  const [sheet, setSheet] = useState(null);       // {astro, mode}
  const [profile, setProfile] = useState(null);   // {astrologer, reviews}
  const load = useCallback(async () => {
    try { const s = await apiBridge("status"); setSt(s); if (s.enabled) { const l = await apiBridge("list"); setList(l.astrologers || []); } } catch (e) { setErr(errCode(e)); setSt((x) => x || { enabled: false, failed: true }); }
  }, []);
  useEffect(() => { load(); const id = setInterval(() => { if (document.visibilityState === "visible") apiBridge("list").then((l) => setList(l.astrologers || [])).catch(() => {}); }, 20000); return () => clearInterval(id); }, [load]);
  const openProfile = async (a) => { try { setProfile(await apiBridge("profile", { uid: a.uid })); } catch (e) { setErr(errCode(e)); } };

  if (!st) return <div className="br-page"><Top title={t("br.title")} onBack={onBack} /><div className="br-loading">{t("common.searching")}</div></div>;
  if (!st.enabled) return (
    <div className="br-page"><Top title={t("br.title")} onBack={onBack} />
      <div className="br-card"><Msg>{st.failed ? t("common.fetchFail") : t("br.soon")}</Msg>{st.failed && <button className="br-btn ghost" onClick={() => { setSt(null); load(); }}>{t("common.retry")}</button>}</div>
    </div>
  );
  const wallet = (
    <button className="br-wallet-chip" data-br-wallet onClick={() => setTab("wallet")}><Wallet size={15} /> {rs(st.balance)}</button>
  );
  return (
    <div className="br-page" data-bridge>
      <Top title={t("br.title")} sub={t("br.sub")} onBack={onBack} right={wallet} />
      {st.active && (
        <button className="br-banner" data-br-active onClick={() => onOpen(st.active.id, "user")}>
          <MessageCircle size={18} /> <span>{st.active.status === "requested" ? t("br.activeWaiting", { name: st.active.astro.name }) : t("br.activeLive", { name: st.active.astro.name })}</span> <ChevronRight size={18} />
        </button>
      )}
      <div className="br-tabs" role="tablist">
        {["list", "wallet", "history"].map((k) => <button key={k} role="tab" data-br-tab={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{t(`br.tab.${k}`)}</button>)}
      </div>
      {err && <Msg kind="bad">{t(`br.err.${err}`) !== `br.err.${err}` ? t(`br.err.${err}`) : t("common.fetchFail")}</Msg>}

      {tab === "list" && (
        <>
          <div className="br-trust"><ShieldCheck size={16} /> {t("br.trust")}</div>
          {list && list.length === 0 && <div className="br-card"><Msg>{t("br.noneYet")}</Msg></div>}
          {(list || []).map((a) => {
            const state = a.online ? (a.busy ? "busy" : "on") : "off";
            return (
              <div className="br-card br-astro" key={a.uid} data-br-astro={a.uid}>
                <button className="br-astro-head" onClick={() => openProfile(a)}>
                  <Avatar name={a.name} />
                  <span className="br-astro-info">
                    <b>{a.name} <BadgeCheck size={15} color="#2e7d5b" /></b>
                    <small>{t("br.years", { n: a.years })} · {a.langs.map((l) => t(`br.lang.${l}`)).join(", ")}</small>
                    <Stars value={a.rating} n={a.ratingN} t={t} />
                  </span>
                  <span className={`br-state ${state}`}>{t(`br.state.${state}`)}</span>
                </button>
                <div className="br-skills">{a.skills.slice(0, 4).map((k) => <span key={k}>{t(`br.skill.${k}`)}</span>)}</div>
                <div className="br-astro-foot">
                  <span className="br-rate">{t("br.perMin", { p: rs(a.rate) })}</span>
                  <button className="br-btn" data-br-start="chat" disabled={state !== "on"} onClick={() => setSheet({ astro: a, mode: "chat" })}><MessageCircle size={15} /> {t("br.chat")}</button>
                  <button className="br-btn ghost" data-br-start="voice" disabled={state !== "on"} onClick={() => setSheet({ astro: a, mode: "voice" })}><Phone size={15} /> {t("br.voice")}</button>
                </div>
              </div>
            );
          })}
          <button className="br-link" data-br-join onClick={onAstroDesk}>{t("br.joinAsAstro")} <ChevronRight size={16} /></button>
        </>
      )}
      {tab === "wallet" && <WalletPane st={st} pay={pay} onChange={load} fmtD={fmtD} />}
      {tab === "history" && <HistoryPane onOpen={onOpen} fmtD={fmtD} />}

      {profile && (
        <div className="br-sheet" onClick={() => setProfile(null)}>
          <div className="br-sheet-in" onClick={(e) => e.stopPropagation()} data-br-profile>
            <div className="br-astro-head static"><Avatar name={profile.astrologer.name} size={56} /><span className="br-astro-info"><b>{profile.astrologer.name}</b><small>{t("br.years", { n: profile.astrologer.years })} · {t("br.minutesDone", { n: profile.astrologer.minutes })}</small><Stars value={profile.astrologer.rating} n={profile.astrologer.ratingN} t={t} /></span></div>
            {profile.astrologer.bio && <p className="br-bio">{profile.astrologer.bio}</p>}
            <div className="br-skills">{profile.astrologer.skills.map((k) => <span key={k}>{t(`br.skill.${k}`)}</span>)}</div>
            <div className="br-sub-h">{t("br.reviews")}</div>
            {profile.reviews.length === 0 && <Msg>{t("br.noReviews")}</Msg>}
            {profile.reviews.map((r, i) => <div className="br-review" key={i}><span>{"★".repeat(r.stars)}<i>{"★".repeat(5 - r.stars)}</i></span>{r.review && <p>{r.review}</p>}<small>{fmtD(r.at)}</small></div>)}
            <button className="br-btn ghost wide" onClick={() => setProfile(null)}>{t("br.close")}</button>
          </div>
        </div>
      )}
      {sheet && <StartSheet sheet={sheet} st={st} profiles={profiles} onClose={() => setSheet(null)} onWallet={() => { setSheet(null); setTab("wallet"); }}
        onStarted={(sid, tk) => { setSheet(null); onOpen(sid, "user", tk); }} />}
    </div>
  );
}

function StartSheet({ sheet, st, profiles, onClose, onWallet, onStarted }) {
  const { t } = useLang();
  const a = sheet.astro;
  const need = a.rate * (st.config ? st.config.minMinutes : 5);
  const opts = profiles.filter((p) => p && p.dob).slice(0, 8);
  const [pick, setPick] = useState(opts.length ? 0 : -1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const low = st.balance < need;
  const go = async () => {
    setBusy(true); setErr("");
    try { const r = await apiBridge("start", { astro: a.uid, mode: sheet.mode, share: pick >= 0 ? shareOf(opts[pick]) : null, uname: pick >= 0 ? opts[pick].name : "" }); onStarted(r.session.id, r.ticket); }
    catch (e) { setErr(errCode(e)); setBusy(false); }
  };
  return (
    <div className="br-sheet" onClick={onClose}>
      <div className="br-sheet-in" onClick={(e) => e.stopPropagation()} data-br-sheet>
        <div className="br-sub-h">{sheet.mode === "voice" ? t("br.startVoiceWith", { name: a.name }) : t("br.startChatWith", { name: a.name })}</div>
        <div className="br-kv"><span>{t("br.rate")}</span><b>{t("br.perMin", { p: rs(a.rate) })}</b></div>
        <div className="br-kv"><span>{t("br.balance")}</span><b>{rs(st.balance)}</b></div>
        <p className="br-note">{t("br.billingNote", { n: st.config ? st.config.minMinutes : 5, p: rs(need) })}</p>
        {low ? (
          <>
            <Msg kind="care">{t("br.needMore", { p: rs(need - st.balance) })}</Msg>
            <button className="br-btn wide" data-br-to-wallet onClick={onWallet}><Wallet size={16} /> {t("br.addMoney")}</button>
          </>
        ) : (
          <>
            <div className="br-sub-h">{t("br.shareTitle")}</div>
            {opts.map((p, i) => (
              <label key={i} className={`br-radio ${pick === i ? "on" : ""}`} data-br-share={i}><input type="radio" checked={pick === i} onChange={() => setPick(i)} /> <span><b>{p.name}</b><small>{p.dob}{p.tob ? ` · ${p.tob}` : ""}{p.pob ? ` · ${p.pob}` : ""}</small></span></label>
            ))}
            <label className={`br-radio ${pick === -1 ? "on" : ""}`} data-br-share="none"><input type="radio" checked={pick === -1} onChange={() => setPick(-1)} /> <span><b>{t("br.shareNone")}</b></span></label>
            <p className="br-note"><ShieldCheck size={14} /> {t("br.privacyNote")}</p>
            {err && <Msg kind="bad">{t(`br.err.${err}`) !== `br.err.${err}` ? t(`br.err.${err}`) : t("common.fetchFail")}</Msg>}
            <button className="br-btn wide" data-br-send disabled={busy} onClick={go}>{busy ? t("common.searching") : t("br.sendRequest")}</button>
          </>
        )}
        <button className="br-btn ghost wide" onClick={onClose}>{t("br.cancel")}</button>
      </div>
    </div>
  );
}

function WalletPane({ st, pay, onChange, fmtD }) {
  const { t } = useLang();
  const [w, setW] = useState(null);
  const [busy, setBusy] = useState(0);
  const [msg, setMsg] = useState(null);
  const loadW = useCallback(() => apiBridge("wallet").then(setW).catch(() => setW({ balance: st.balance, ledger: [] })), [st.balance]);
  useEffect(() => { loadW(); }, [loadW]);
  const buy = async (n) => {
    setBusy(n); setMsg(null);
    try {
      const proof = await pay.payFor(`wallet_${n}`, { description: t("br.walletTopup", { p: `₹${n}` }) });
      await apiBridge("topup", { pack: n, ...proof });
      setMsg({ kind: "good", text: t("br.topupOk", { p: `₹${n}` }) }); loadW(); onChange && onChange();
    } catch (e) { if (errCode(e) !== "cancelled") setMsg({ kind: "bad", text: t("br.topupFail") }); }
    setBusy(0);
  };
  const KIND = (k) => t(`br.led.${k}`) !== `br.led.${k}` ? t(`br.led.${k}`) : k;
  return (
    <div className="br-card" data-br-wallet-pane>
      <div className="br-balance"><small>{t("br.balance")}</small><b data-br-balance>{rs(w ? w.balance : st.balance)}</b></div>
      {pay.twa ? <Msg>{t("br.webOnly")}</Msg> : !st.pay ? <Msg>{t("br.topupSoon")}</Msg> : (
        <div className="br-packs">{(st.packs || []).map((n) => <button key={n} data-br-pack={n} disabled={!!busy} onClick={() => buy(n)}>{busy === n ? "…" : `₹${n}`}</button>)}</div>
      )}
      {msg && <Msg kind={msg.kind}>{msg.text}</Msg>}
      <div className="br-sub-h">{t("br.ledger")}</div>
      {w && w.ledger.length === 0 && <Msg>{t("br.noLedger")}</Msg>}
      {w && w.ledger.map((l, i) => (
        <div className="br-led" key={i}><span><b>{KIND(l.kind)}</b><small>{fmtD(l.at)} · {clock(l.at)}</small></span><b className={l.delta >= 0 ? "plus" : "minus"}>{l.delta >= 0 ? "+" : "−"}{rs(Math.abs(l.delta))}</b></div>
      ))}
    </div>
  );
}

function RateBox({ sid, onDone }) {
  const { t } = useLang();
  const [stars, setStars] = useState(0), [review, setReview] = useState(""), [busy, setBusy] = useState(false);
  const save = async () => { if (!stars) return; setBusy(true); try { await apiBridge("rate", { sid, stars, review }); onDone && onDone(); } catch (_) { setBusy(false); } };
  return (
    <div className="br-rate-box" data-br-rate>
      <div className="br-sub-h">{t("br.rateTitle")}</div>
      <div className="br-star-pick">{[1, 2, 3, 4, 5].map((n) => <button key={n} data-br-star={n} aria-label={String(n)} onClick={() => setStars(n)}><Star size={28} fill={n <= stars ? "#f2a81d" : "none"} color="#f2a81d" /></button>)}</div>
      <textarea rows={2} maxLength={300} value={review} onChange={(e) => setReview(e.target.value)} placeholder={t("br.reviewPh")} />
      <button className="br-btn wide" disabled={!stars || busy} onClick={save}>{t("br.submit")}</button>
    </div>
  );
}
function ReportBox({ sid, canBlock, onDone }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [block, setBlock] = useState(false), [done, setDone] = useState(false);
  if (done) return <Msg kind="good">{t("br.reportThanks")}</Msg>;
  if (!open) return <button className="br-link small" data-br-report onClick={() => setOpen(true)}><Flag size={14} /> {t("br.report")}</button>;
  const send = async () => { if (!reason.trim()) return; try { await apiBridge("report", { sid, reason, block }); setDone(true); onDone && onDone(); } catch (_) { /* keep open */ } };
  return (
    <div className="br-report">
      <textarea rows={3} maxLength={400} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("br.reportPh")} />
      {canBlock && <label className="br-check"><input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} /> {t("br.blockAstro")}</label>}
      <button className="br-btn wide" onClick={send}>{t("br.reportSend")}</button>
    </div>
  );
}

function HistoryPane({ onOpen, fmtD }) {
  const { t } = useLang();
  const [rows, setRows] = useState(null);
  const load = useCallback(() => apiBridge("history").then((r) => setRows(r.sessions || [])).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <div className="br-loading">{t("common.searching")}</div>;
  if (!rows.length) return <div className="br-card"><Msg>{t("br.noHistory")}</Msg></div>;
  return rows.map((s) => (
    <div className="br-card" key={s.id} data-br-hist={s.status}>
      <div className="br-hist-h"><Avatar name={s.astro.name} size={36} /><span><b>{s.astro.name}</b><small>{fmtD(s.created)} · {clock(s.created)} · {t(`br.mode.${s.mode}`)}</small></span>
        {["requested", "active"].includes(s.status) && <button className="br-btn" onClick={() => onOpen(s.id, "user")}>{t("br.resume")}</button>}</div>
      <div className="br-hist-b">
        <span>{t(`br.status.${s.status}`)}{s.reason && s.status === "ended" ? ` · ${t(`br.reason.${s.reason}`)}` : ""}</span>
        {s.mins > 0 && <span>{t("br.minutesN", { n: s.mins })} · {rs(s.charged)}{s.refunded > 0 ? ` (${t("br.refundedP", { p: rs(s.refunded) })})` : ""}</span>}
      </div>
      {s.status === "ended" && !s.rated && s.mins > 0 && <RateBox sid={s.id} onDone={load} />}
      {s.status === "ended" && s.rated && <div className="br-stars small">{"★".repeat(s.stars || 0)}</div>}
      {["ended", "declined", "expired", "cancelled"].includes(s.status) && <ReportBox sid={s.id} canBlock />}
    </div>
  ));
}

// ═══════ அமர்வு (அரட்டை + குரல்) ═══════
export function BridgeChat({ sid, role, onBack, ticket: firstTicket = "" }) {
  const { t, lang } = useLang();
  const now = useNow(1000);
  const [s, setS] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [bal, setBal] = useState(null);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [notice, setNotice] = useState(null);
  const [warn, setWarn] = useState(null);
  const [other, setOther] = useState(true);
  const [gone, setGone] = useState("");
  const [voice, setVoice] = useState("off");   // off | ringing | calling | on | failed
  const [muted, setMuted] = useState(false);
  const listRef = useRef(null), typingTimer = useRef(null), lastTyping = useRef(0);
  const pcRef = useRef(null), streamRef = useRef(null), audioRef = useRef(null), pendingOffer = useRef(null), iceQ = useRef([]);

  const stopVoice = useCallback((notify, sendFn) => {
    try { if (notify && sendFn) sendFn({ t: "rtc", data: { type: "bye" } }); } catch (_) { /* ignore */ }
    try { pcRef.current && pcRef.current.close(); } catch (_) { /* ignore */ }
    pcRef.current = null;
    try { streamRef.current && streamRef.current.getTracks().forEach((x) => x.stop()); } catch (_) { /* ignore */ }
    streamRef.current = null; pendingOffer.current = null; iceQ.current = [];
    setVoice("off"); setMuted(false);
  }, []);

  const onEvent = useCallback((m) => {
    switch (m.t) {
      case "hello": setS(m.session); setMsgs(m.history || []); if (m.balance != null) setBal(m.balance); break;
      case "state": setS(m.session); if (m.balance != null) setBal(m.balance); break;
      case "msg": setMsgs((x) => (x.some((y) => y.id === m.m.id) ? x : [...x, m.m])); setTyping(false); break;
      case "typing": setTyping(true); clearTimeout(typingTimer.current); typingTimer.current = setTimeout(() => setTyping(false), 4000); break;
      case "notice": setNotice({ code: m.code, text: m.text || "" }); break;
      case "warn": setWarn(m); break;
      case "presence": setOther(!!m.on); break;
      case "ended": setS(m.session); if (m.balance != null) setBal(m.balance); stopVoice(false); break;
      case "gone": setGone(m.code); break;
      case "rtc": handleRtc(m.data); break; // eslint-disable-line no-use-before-define
      case "rtcon": setVoice((v) => (v === "calling" ? "on" : v)); break;
      default: break;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { conn, send } = useBridgeSocket(sid, onEvent, firstTicket);

  // ── குரல் (WebRTC) — பயனர் அழைப்பவர்; ஜோதிடர் ஏற்பவர். சிக்னல் அதே WebSocket வழி ──
  const setupPc = async () => {
    const ice = await apiBridge("ice").catch(() => ({ iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }] }));
    const pc = new RTCPeerConnection({ iceServers: ice.iceServers });
    pcRef.current = pc;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
    streamRef.current = stream;
    stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
    pc.ontrack = (e) => { if (audioRef.current) { audioRef.current.srcObject = e.streams[0]; audioRef.current.play().catch(() => {}); } };
    pc.onicecandidate = (e) => { if (e.candidate) send({ t: "rtc", data: { type: "ice", c: e.candidate.toJSON() } }); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") { setVoice("on"); send({ t: "rtcon" }); }
      else if (pc.connectionState === "failed") setVoice("failed");
    };
    return pc;
  };
  const flushIce = async () => { const pc = pcRef.current; if (!pc) return; for (const c of iceQ.current.splice(0)) { try { await pc.addIceCandidate(c); } catch (_) { /* ignore */ } } };
  const callStart = async () => {
    try { setVoice("calling"); const pc = await setupPc(); const off = await pc.createOffer(); await pc.setLocalDescription(off); send({ t: "rtc", data: { type: "offer", sdp: off.sdp } }); }
    catch (_) { stopVoice(false); setVoice("failed"); }
  };
  const callAccept = async () => {
    const offer = pendingOffer.current; if (!offer) return;
    try { setVoice("calling"); const pc = await setupPc(); await pc.setRemoteDescription({ type: "offer", sdp: offer }); await flushIce(); const ans = await pc.createAnswer(); await pc.setLocalDescription(ans); send({ t: "rtc", data: { type: "answer", sdp: ans.sdp } }); }
    catch (_) { stopVoice(true, send); setVoice("failed"); }
  };
  async function handleRtc(d) {
    if (!d || typeof d !== "object") return;
    if (d.type === "offer") { pendingOffer.current = d.sdp; setVoice("ringing"); return; }
    if (d.type === "answer" && pcRef.current) { try { await pcRef.current.setRemoteDescription({ type: "answer", sdp: d.sdp }); await flushIce(); } catch (_) { setVoice("failed"); } return; }
    if (d.type === "ice" && d.c) { const pc = pcRef.current; if (pc && pc.remoteDescription) { try { await pc.addIceCandidate(d.c); } catch (_) { /* ignore */ } } else iceQ.current.push(d.c); return; }
    if (d.type === "bye") stopVoice(false);
  }
  useEffect(() => () => stopVoice(false), [stopVoice]);
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs, typing, notice]);

  const sendMsg = () => {
    const v = text.trim(); if (!v || !s || s.status !== "active") return;
    if (send({ t: "msg", text: v, lang })) { setText(""); setNotice(null); }
  };
  const onType = (v) => { setText(v); const n = Date.now(); if (n - lastTyping.current > 3000 && s && s.status === "active") { lastTyping.current = n; send({ t: "typing" }); } };
  const end = async () => {
    if (!window.confirm(t(role === "user" ? "br.endConfirm" : "br.endConfirmAstro"))) return;
    if (!send({ t: "end" })) { try { const r = await apiBridge("end", { sid }); setS(r.session); } catch (_) { /* ignore */ } }
  };

  if (gone) return <div className="br-page"><Top title={t("br.title")} onBack={onBack} /><div className="br-card"><Msg kind="bad">{t("br.sessionGone")}</Msg></div></div>;
  if (!s) return <div className="br-page"><Top title={t("br.title")} onBack={onBack} /><div className="br-loading">{conn === "open" ? t("common.searching") : t("br.connecting")}</div></div>;
  const otherName = role === "user" ? s.astro.name : (s.userName || t("br.aUser"));
  const live = s.status === "active", waiting = s.status === "requested", ended = !live && !waiting;
  let sub = "";
  if (waiting) sub = role === "user" ? t("br.waitingFor", { s: Math.max(0, Math.round((s.expires - now) / 1000)) }) : t("br.newRequest");
  else if (live) sub = `${mmss(now - s.started)} · ${t("br.perMin", { p: rs(s.rate) })}`;
  else sub = t(`br.status.${s.status}`);
  const NOTE = (n) => {
    const k = `br.notice.${n.code}`;
    return n.text || (t(k) !== k ? t(k) : "");
  };
  return (
    <div className="br-page br-chat" data-br-chat={s.status}>
      <Top title={otherName} sub={sub} onBack={onBack} right={live && (
        <span className="br-top-actions">
          {voice === "off" && role === "user" && <button className="br-icon" data-br-call onClick={callStart} aria-label={t("br.voiceCall")}><Phone size={18} /></button>}
          <button className="br-icon end" data-br-end onClick={end} aria-label={t("br.end")}><PhoneOff size={18} /></button>
        </span>
      )} />
      {role === "user" && bal != null && <div className="br-balbar"><Wallet size={14} /> {t("br.balance")}: <b>{rs(bal)}</b>{live && <span> · {t("br.minLeft", { n: Math.floor(bal / s.rate) })}</span>}</div>}
      {role === "astro" && s.shared && <SharedBirth shared={s.shared} />}
      {conn !== "open" && !ended && <Msg kind="care">{t("br.reconnecting")}</Msg>}
      {live && !other && <Msg kind="care">{t("br.otherAway")}</Msg>}
      {warn && live && role === "user" && <Msg kind="care">{t("br.lowBalance", { n: warn.minutesLeft })}</Msg>}
      {voice !== "off" && (
        <div className={`br-voice ${voice}`} data-br-voice={voice}>
          <Mic size={18} /> <span>{t(`br.voiceState.${voice}`)}</span>
          {voice === "ringing" && <button className="br-btn" data-br-answer onClick={callAccept}>{t("br.answer")}</button>}
          {voice === "on" && <button className="br-icon" onClick={() => { const tr = streamRef.current && streamRef.current.getAudioTracks()[0]; if (tr) { tr.enabled = muted; setMuted(!muted); } }}>{muted ? <MicOff size={18} /> : <Mic size={18} />}</button>}
          <button className="br-icon end" onClick={() => stopVoice(true, send)} aria-label={t("br.hangup")}><PhoneOff size={16} /></button>
        </div>
      )}
      <audio ref={audioRef} autoPlay playsInline />
      <div className="br-msgs" ref={listRef}>
        {waiting && <div className="br-wait"><Clock3 size={22} /><p>{role === "user" ? t("br.waitingText", { name: otherName }) : t("br.acceptHint")}</p>
          {role === "user" && <button className="br-btn ghost" data-br-cancel onClick={end}>{t("br.cancelRequest")}</button>}</div>}
        {live && msgs.length === 0 && <Msg>{role === "user" ? t("br.startHint") : t("br.startHintAstro")}</Msg>}
        {msgs.map((m) => (
          <div key={m.id} className={`br-bubble ${m.role === role ? "me" : "them"}`} data-br-msg={m.role}>
            <span>{m.text}</span><small>{clock(m.at)}</small>
          </div>
        ))}
        {typing && live && <div className="br-typing">{t("br.typing", { name: otherName })}</div>}
        {notice && NOTE(notice) && <Msg kind={notice.code === "crisis" ? "bad" : "care"}><CircleAlert size={14} /> {NOTE(notice)}</Msg>}
        {ended && (
          <div className="br-ended" data-br-ended>
            <b>{t("br.sessionEnded")}</b>
            {s.reason && <small>{t(`br.reason.${s.reason}`)}</small>}
            {s.mins > 0 && <span>{t("br.minutesN", { n: s.mins })} · {role === "user" ? rs(s.charged) : t("br.earned", { p: rs(s.earn || 0) })}</span>}
            {role === "user" && s.refunded > 0 && <Msg kind="good">{t("br.refundedP", { p: rs(s.refunded) })}</Msg>}
            {role === "user" && s.status === "ended" && !s.rated && s.mins > 0 && <RateBox sid={s.id} onDone={() => setS({ ...s, rated: true })} />}
            <ReportBox sid={s.id} canBlock={role === "user"} />
            <button className="br-btn ghost wide" onClick={onBack}>{t("br.backToList")}</button>
          </div>
        )}
      </div>
      {live && (
        <div className="br-input">
          <textarea rows={1} maxLength={1000} value={text} data-br-input onChange={(e) => onType(e.target.value)} placeholder={t("br.typeHere")}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); } }} />
          <button className="br-send" data-br-sendmsg onClick={sendMsg} disabled={!text.trim()} aria-label={t("br.send")}><Send size={18} /></button>
        </div>
      )}
      {live && <div className="br-foot-note"><ShieldCheck size={12} /> {t("br.chatRules")}</div>}
    </div>
  );
}

// ஜோதிடருக்கு: பயனர் பகிர்ந்த பிறப்பு விவரம் + ராசிக் கட்டம் (செயலியின் அதே கணக்கு; /api/compute)
function SharedBirth({ shared }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [rep, setRep] = useState(null);
  const birth = useMemo(() => {
    const m = String(shared.dob || "").match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (!m) return null;
    const dobISO = `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
    const lat = Number.isFinite(shared.lat) ? shared.lat : 13.08, lon = Number.isFinite(shared.lon) ? shared.lon : 80.27;
    return { dobISO, time24: shared.time || "06:00", lat, lon, ayanamsaKey: "lahiri", ...(shared.tz ? { tz: shared.tz } : {}), name: shared.name || "" };
  }, [shared]);
  const show = async () => { setOpen(!open); if (!rep && birth) { try { const { report } = await apiCompute(birth); setRep(report); } catch (_) { setRep("error"); } } };
  const h = rep && rep !== "error" ? rep.horoscope : null;
  return (
    <div className="br-shared" data-br-shared>
      <div><UserRound size={15} /> <b>{shared.name || t("br.aUser")}</b> · {shared.dob}{shared.time ? ` · ${shared.time}` : ""}{shared.pob ? ` · ${shared.pob}` : ""}{shared.gender ? ` · ${shared.gender}` : ""}</div>
      {birth && <button className="br-link small" data-br-chart onClick={show}>{open ? t("br.hideChart") : t("br.showChart")}</button>}
      {open && rep === "error" && <Msg kind="bad">{t("common.fetchFail")}</Msg>}
      {open && h && (
        <div className="br-chartbox">
          <div className="br-kv"><span>{t("br.lagna")}</span><b>{h.lagnaRashi || ""}</b></div>
          <div className="br-kv"><span>{t("br.rasi")}</span><b>{h.moonRashi || ""}</b></div>
          <div className="br-kv"><span>{t("br.nakshatra")}</span><b>{h.nakshatra || ""}</b></div>
          <div className="br-svg" dangerouslySetInnerHTML={{ __html: chartSVGString(h.placements, h.lagna, t("br.rasiChart"), false) }} />
        </div>
      )}
    </div>
  );
}

// ═══════ ஜோதிடர் மேசை + நிர்வாகம் ═══════
const blankProfile = (cfg) => ({ name: "", years: 5, langs: ["ta"], skills: [], rate: cfg ? cfg.rateDefault : 1500, bio: "", payout: "" });
function ProfileForm({ init, cfg, onSave, saving, submitLabel }) {
  const { t } = useLang();
  const [f, setF] = useState(init);
  const [agree, setAgree] = useState(!!init.name);
  const tog = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const rateRs = Math.round(f.rate / 100);
  const ok = f.name.trim().length >= 2 && f.langs.length && f.skills.length && f.rate >= cfg.rateMin && f.rate <= cfg.rateMax && agree;
  return (
    <div className="br-form" data-br-form>
      <label>{t("br.f.name")}<input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} data-br-f="name" /></label>
      <label>{t("br.f.years")}<input type="number" min={0} max={70} value={f.years} onChange={(e) => setF({ ...f, years: Number(e.target.value) })} /></label>
      <div className="br-f-l">{t("br.f.langs")}</div>
      <div className="br-chips">{cfg.langs.map((l) => <button key={l} className={f.langs.includes(l) ? "on" : ""} onClick={() => tog("langs", l)}>{t(`br.lang.${l}`)}</button>)}</div>
      <div className="br-f-l">{t("br.f.skills")}</div>
      <div className="br-chips" data-br-skills>{cfg.skills.map((k) => <button key={k} className={f.skills.includes(k) ? "on" : ""} onClick={() => tog("skills", k)}>{t(`br.skill.${k}`)}</button>)}</div>
      <label>{t("br.f.rate", { min: cfg.rateMin / 100, max: cfg.rateMax / 100 })}<input type="number" min={cfg.rateMin / 100} max={cfg.rateMax / 100} value={rateRs} onChange={(e) => setF({ ...f, rate: Math.round(Number(e.target.value) * 100) })} data-br-f="rate" /></label>
      <p className="br-note">{t("br.f.rateNote", { pct: Math.round((10000 - cfg.commissionBp) / 100), p: rs(Math.floor(f.rate * (10000 - cfg.commissionBp) / 10000)) })}</p>
      <label>{t("br.f.bio")}<textarea rows={4} maxLength={500} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
      <label>{t("br.f.payout")}<input value={f.payout} maxLength={120} onChange={(e) => setF({ ...f, payout: e.target.value })} placeholder={t("br.f.payoutPh")} /></label>
      <label className="br-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} data-br-agree /> <span>{t("br.f.agree")} <a href="/astrologer-terms.html" target="_blank" rel="noopener">{t("br.f.terms")}</a></span></label>
      <button className="br-btn wide" data-br-submit disabled={!ok || saving} onClick={() => onSave(f)}>{saving ? t("common.searching") : submitLabel}</button>
    </div>
  );
}

export function AstroDesk({ onBack, onOpen, account = {}, linkGoogle }) {
  const { t } = useLang();
  const fmtD = useDateFmt();
  const now = useNow(1000);
  const [st, setSt] = useState(null);
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState("desk");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [reqs, setReqs] = useState([]);
  const [linking, setLinking] = useState(false);
  const load = useCallback(async () => {
    try { const s = await apiBridge("status"); setSt(s); if (s.enabled) { const m = await apiBridge("astroMe"); setMe(m); setReqs(m.pending || []); } }
    catch (_) { setSt((x) => x || { enabled: false, failed: true }); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const a = me && me.astro;
  const online = !!(a && a.status === "approved" && a.online);
  // இணைப்பில் இருக்கும்போது மட்டும் lobby socket — கோரிக்கைகள் நேரடியாக இங்கே வரும்
  const onLobby = useCallback((m) => {
    if (m.t === "hello") setReqs(m.pending || []);
    if (m.t === "req") {
      setReqs((x) => [...x.filter((y) => y.id !== m.session.id), m.session]);
      try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) { /* ignore */ }
      try { if (window.Notification && Notification.permission === "granted" && document.visibilityState !== "visible") new Notification(t("br.newRequest"), { body: m.session.userName || "" }); } catch (_) { /* ignore */ }
    }
    if (m.t === "state") setReqs((x) => x.map((y) => (y.id === m.session.id ? m.session : y)).filter((y) => ["requested", "active"].includes(y.status)));
  }, [t]);
  useBridgeSocket(online ? "lobby" : null, onLobby);
  const setOnline = async (on) => {
    try { if (on && window.Notification && Notification.permission === "default") Notification.requestPermission().catch(() => {}); } catch (_) { /* ignore */ }
    try { const r = await apiBridge("online", { on }); setMe((m) => ({ ...m, astro: r.astro })); } catch (_) { setMsg({ kind: "bad", text: t("common.fetchFail") }); }
  };
  const save = async (f, action) => {
    setSaving(true); setMsg(null);
    try { const r = await apiBridge(action, f); setMsg({ kind: "good", text: r.reapproval ? t("br.renamed") : action === "apply" ? t("br.applied") : t("br.saved") }); await load(); }
    catch (e) { const c = errCode(e); setMsg({ kind: "bad", text: t(`br.err.${c}`) !== `br.err.${c}` ? t(`br.err.${c}`) : t("common.fetchFail") }); }
    setSaving(false);
  };
  const accept = async (sid) => { try { const r = await apiBridge("accept", { sid }); onOpen(sid, "astro", r.ticket); } catch (e) { setMsg({ kind: "bad", text: t(`br.err.${errCode(e)}`) !== `br.err.${errCode(e)}` ? t(`br.err.${errCode(e)}`) : t("common.fetchFail") }); load(); } };
  const decline = async (sid) => { try { await apiBridge("decline", { sid }); } catch (_) { /* ignore */ } setReqs((x) => x.filter((y) => y.id !== sid)); };

  if (!st) return <div className="br-page"><Top title={t("br.desk")} onBack={onBack} /><div className="br-loading">{t("common.searching")}</div></div>;
  if (!st.enabled) return <div className="br-page"><Top title={t("br.desk")} onBack={onBack} /><div className="br-card"><Msg>{st.failed ? t("common.fetchFail") : t("br.soon")}</Msg></div></div>;
  const cfg = st.config;
  return (
    <div className="br-page" data-astro-desk>
      <Top title={t("br.desk")} sub={a ? t(`br.astroStatus.${a.status}`) : t("br.joinSub")} onBack={onBack} />
      {st.admin && (
        <div className="br-tabs">
          <button className={tab === "desk" ? "on" : ""} onClick={() => setTab("desk")}>{t("br.desk")}</button>
          <button className={tab === "admin" ? "on" : ""} data-br-admin-tab onClick={() => setTab("admin")}>{t("br.admin")}</button>
        </div>
      )}
      {msg && <Msg kind={msg.kind}>{msg.text}</Msg>}
      {tab === "admin" && st.admin && <AdminPane fmtD={fmtD} />}
      {tab === "desk" && !a && (
        <div className="br-card">
          <p className="br-bio">{t("br.joinIntro", { pct: Math.round((10000 - cfg.commissionBp) / 100) })}</p>
          {!account.linked ? (
            <>
              <Msg kind="care">{t("br.needGoogle")}</Msg>
              <button className="br-btn wide" data-br-link-google disabled={linking} onClick={async () => { setLinking(true); try { await linkGoogle(); await load(); } catch (_) { setMsg({ kind: "bad", text: t("br.linkFail") }); } setLinking(false); }}>{t("br.linkGoogle")}</button>
            </>
          ) : <ProfileForm init={blankProfile(cfg)} cfg={cfg} saving={saving} submitLabel={t("br.apply")} onSave={(f) => save(f, "apply")} />}
        </div>
      )}
      {tab === "desk" && a && a.status === "rejected" && (
        <div className="br-card"><Msg kind="care">{t("br.rejected")}{a.note ? ` — ${a.note}` : ""}</Msg>
          <ProfileForm init={{ ...blankProfile(cfg), ...a, rate: a.rate }} cfg={cfg} saving={saving} submitLabel={t("br.reapply")} onSave={(f) => save(f, "apply")} /></div>
      )}
      {tab === "desk" && a && a.status === "pending" && <div className="br-card" data-br-pending><Msg>{t("br.pendingText")}</Msg></div>}
      {tab === "desk" && a && a.status === "suspended" && <div className="br-card"><Msg kind="bad">{t("br.suspended")}{a.note ? ` — ${a.note}` : ""}</Msg></div>}
      {tab === "desk" && a && a.status === "approved" && (
        <>
          <div className="br-card br-online">
            <span><b>{online ? t("br.youOnline") : t("br.youOffline")}</b><small>{t("br.onlineNote")}</small></span>
            <button className={`br-toggle ${online ? "on" : ""}`} data-br-online onClick={() => setOnline(!online)} aria-pressed={online}><Power size={18} /></button>
          </div>
          {reqs.map((r) => (
            <div className="br-card br-req" key={r.id} data-br-req={r.status}>
              <div className="br-hist-h"><Avatar name={r.userName || "?"} size={36} /><span><b>{r.userName || t("br.aUser")}</b><small>{t(`br.mode.${r.mode}`)} · {t("br.perMin", { p: rs(r.rate) })}</small></span></div>
              {r.shared && <div className="br-note">{r.shared.dob}{r.shared.time ? ` · ${r.shared.time}` : ""}{r.shared.pob ? ` · ${r.shared.pob}` : ""}</div>}
              {r.status === "requested" ? (
                <div className="br-astro-foot"><span className="br-rate">{t("br.secondsLeft", { s: Math.max(0, Math.round((r.expires - now) / 1000)) })}</span>
                  <button className="br-btn" data-br-accept onClick={() => accept(r.id)}>{t("br.accept")}</button>
                  <button className="br-btn ghost" onClick={() => decline(r.id)}>{t("br.decline")}</button></div>
              ) : <button className="br-btn wide" onClick={() => onOpen(r.id, "astro")}>{t("br.resume")}</button>}
            </div>
          ))}
          <div className="br-card">
            <div className="br-sub-h">{t("br.earnings")}</div>
            <div className="br-kv"><span>{t("br.earnedTotal")}</span><b>{rs(a.earned)}</b></div>
            <div className="br-kv"><span>{t("br.paidOut")}</span><b>{rs(a.paid)}</b></div>
            <div className="br-kv"><span>{t("br.availableNow")}</span><b data-br-available>{rs(a.available)}</b></div>
            <PayoutBox a={a} cfg={cfg} onDone={load} />
            {(me.payouts || []).map((p) => <div className="br-led" key={p.id}><span><b>{t(`br.payout.${p.status}`)}</b><small>{fmtD(p.req)}{p.ref ? ` · ${p.ref}` : ""}</small></span><b>{rs(p.amount)}</b></div>)}
          </div>
          <div className="br-card">
            <div className="br-sub-h">{t("br.recent")}</div>
            {(me.sessions || []).length === 0 && <Msg>{t("br.noHistory")}</Msg>}
            {(me.sessions || []).slice(0, 15).map((s) => <div className="br-led" key={s.id}><span><b>{s.userName || t("br.aUser")}</b><small>{fmtD(s.created)} · {t(`br.status.${s.status}`)}{s.mins ? ` · ${t("br.minutesN", { n: s.mins })}` : ""}{s.stars ? ` · ${"★".repeat(s.stars)}` : ""}</small></span><b>{rs(s.earn || 0)}</b></div>)}
          </div>
          <details className="br-card"><summary className="br-sub-h">{t("br.editProfile")}</summary>
            <ProfileForm init={{ ...blankProfile(cfg), ...a }} cfg={cfg} saving={saving} submitLabel={t("br.save")} onSave={(f) => save(f, "astroUpdate")} />
          </details>
        </>
      )}
    </div>
  );
}

function PayoutBox({ a, cfg, onDone }) {
  const { t } = useLang();
  const [amt, setAmt] = useState(""), [msg, setMsg] = useState(null);
  const can = a.available >= cfg.minPayout;
  const go = async () => {
    const p = Math.round(Number(amt) * 100);
    try { await apiBridge("payout", { amount: p }); setAmt(""); setMsg({ kind: "good", text: t("br.payoutAsked") }); onDone && onDone(); }
    catch (e) { setMsg({ kind: "bad", text: errCode(e) === "payout info" ? t("br.err.payout info") : t("br.payoutBad", { p: rs(cfg.minPayout) }) }); }
  };
  if (!can) return <p className="br-note">{t("br.payoutMin", { p: rs(cfg.minPayout) })}</p>;
  return (
    <div className="br-payout"><input type="number" min={cfg.minPayout / 100} max={a.available / 100} value={amt} onChange={(e) => setAmt(e.target.value)} placeholder={t("br.payoutPh")} />
      <button className="br-btn" onClick={go} disabled={!amt}>{t("br.payoutAsk")}</button>{msg && <Msg kind={msg.kind}>{msg.text}</Msg>}</div>
  );
}

function AdminPane({ fmtD }) {
  const { t } = useLang();
  const [o, setO] = useState(null);
  const [form, setForm] = useState({ uid: "", amount: "", sid: "", ramount: "" });
  const [msg, setMsg] = useState(null);
  const load = useCallback(() => apiBridge("admin", { op: "overview" }).then(setO).catch(() => setO("error")), []);
  useEffect(() => { load(); }, [load]);
  const op = async (body, okText) => { try { await apiBridge("admin", body); setMsg({ kind: "good", text: okText || t("br.saved") }); load(); } catch (e) { setMsg({ kind: "bad", text: errCode(e) }); } };
  if (!o) return <div className="br-loading">{t("common.searching")}</div>;
  if (o === "error") return <Msg kind="bad">{t("common.fetchFail")}</Msg>;
  return (
    <div data-br-admin>
      {msg && <Msg kind={msg.kind}>{msg.text}</Msg>}
      <div className="br-card">
        <div className="br-sub-h">{t("br.adm.today")}</div>
        <div className="br-kv"><span>{t("br.adm.sessions")}</span><b>{o.today.sessions}</b></div>
        <div className="br-kv"><span>{t("br.adm.gross")}</span><b>{rs(o.today.gross)}</b></div>
        <div className="br-kv"><span>{t("br.adm.platform")}</span><b>{rs(o.today.platform)}</b></div>
        <div className="br-kv"><span>{t("br.adm.totalPlatform")}</span><b>{rs(o.total.platform)}</b></div>
      </div>
      <div className="br-card"><div className="br-sub-h">{t("br.adm.pending")} ({o.pending.length})</div>
        {o.pending.map((a) => (
          <div className="br-adm-row" key={a.uid}><b>{a.name}</b><small>{a.email} · {t("br.years", { n: a.years })} · {t("br.perMin", { p: rs(a.rate) })}</small><p>{a.bio}</p>
            <div className="br-astro-foot"><button className="br-btn" data-br-approve onClick={() => op({ op: "decide", uid: a.uid, decision: "approve" })}>{t("br.adm.approve")}</button>
              <button className="br-btn ghost" onClick={() => { const note = window.prompt(t("br.adm.reason")) || ""; op({ op: "decide", uid: a.uid, decision: "reject", note }); }}>{t("br.adm.reject")}</button></div></div>
        ))}
      </div>
      <div className="br-card"><div className="br-sub-h">{t("br.adm.payouts")} ({o.payouts.length})</div>
        {o.payouts.map((p) => (
          <div className="br-adm-row" key={p.id}><b>{p.name} — {rs(p.amount)}</b><small>{p.info} · {fmtD(p.req)}</small>
            <div className="br-astro-foot"><button className="br-btn" onClick={() => { const ref = window.prompt(t("br.adm.ref")); if (ref) op({ op: "payoutMark", id: p.id, paid: true, ref }); }}>{t("br.adm.markPaid")}</button>
              <button className="br-btn ghost" onClick={() => op({ op: "payoutMark", id: p.id, paid: false, ref: window.prompt(t("br.adm.reason")) || "" })}>{t("br.adm.reject")}</button></div></div>
        ))}
      </div>
      {/* சாதன மாற்றக் கோரிக்கைகள் (ஒரு எண் = ஒரு சாதனம், 2026-12-06) — ஒப்புதல் = பழைய சாதனப் பதிவு நீக்கம்; அடுத்து உள்நுழையும் சாதனம் பதிவாகும் */}
      {(o.devReqs || []).length > 0 && <div className="br-card" data-br-devreqs><div className="br-sub-h">{t("br.adm.devReqs")} ({o.devReqs.length})</div>
        {o.devReqs.map((r) => (
          <div className="br-adm-row" key={r.phone}><b>{r.phone}</b><small>{t("br.adm.devAsked", { date: fmtD(r.at) })}{r.since ? ` · ${t("br.adm.devSince", { date: fmtD(r.since) })}` : ""}</small>
            <div className="br-astro-foot"><button className="br-btn" data-br-dev-approve onClick={() => { if (window.confirm(t("br.adm.devConfirm", { phone: r.phone }))) op({ op: "devReset", phone: r.phone, approve: true }); }}>{t("br.adm.approve")}</button>
              <button className="br-btn ghost" onClick={() => op({ op: "devReset", phone: r.phone, approve: false })}>{t("br.adm.reject")}</button></div></div>
        ))}
      </div>}
      <div className="br-card"><div className="br-sub-h">{t("br.adm.reports")} ({o.reports.length})</div>
        {o.reports.map((r) => <div className="br-adm-row" key={r.id}><b>{r.reason}</b><small>{fmtD(r.at)} · {r.sid}</small><button className="br-link small" onClick={() => op({ op: "reportDone", id: r.id })}>{t("br.adm.done")}</button></div>)}
      </div>
      <div className="br-card"><div className="br-sub-h">{t("br.adm.astrologers")}</div>
        {o.astrologers.map((a) => (
          <div className="br-adm-row" key={a.uid}><b>{a.name} · {t(`br.astroStatus.${a.status}`)}</b><small>{a.email} · {t("br.earnedTotal")} {rs(a.earned)} · {t("br.availableNow")} {rs(a.available)}</small>
            {a.status === "approved" ? <button className="br-link small" onClick={() => op({ op: "decide", uid: a.uid, decision: "suspend", note: window.prompt(t("br.adm.reason")) || "" })}>{t("br.adm.suspend")}</button>
              : <button className="br-link small" onClick={() => op({ op: "decide", uid: a.uid, decision: "reinstate" })}>{t("br.adm.reinstate")}</button>}</div>
        ))}
      </div>
      <div className="br-card br-form"><div className="br-sub-h">{t("br.adm.tools")}</div>
        <label>{t("br.adm.uid")}<input value={form.uid} onChange={(e) => setForm({ ...form, uid: e.target.value })} /></label>
        <label>{t("br.adm.amount")}<input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
        <button className="br-btn" onClick={() => op({ op: "grant", uid: form.uid.trim(), amount: Math.round(Number(form.amount) * 100) }, t("br.adm.granted"))}>{t("br.adm.grant")}</button>
        <label>{t("br.adm.sid")}<input value={form.sid} onChange={(e) => setForm({ ...form, sid: e.target.value })} /></label>
        <label>{t("br.adm.amount")}<input type="number" value={form.ramount} onChange={(e) => setForm({ ...form, ramount: e.target.value })} /></label>
        <button className="br-btn" onClick={() => op({ op: "refund", sid: form.sid.trim(), amount: Math.round(Number(form.ramount) * 100) }, t("br.adm.refunded"))}>{t("br.adm.refund")}</button>
      </div>
    </div>
  );
}
