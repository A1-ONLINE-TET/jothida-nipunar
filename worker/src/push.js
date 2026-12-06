// ═══════════════════════════════════════════════════════════════════
// கைபேசி அறிவிப்புகள் (Web Push) — 2026-12-02 (போட்டி ஒப்பீட்டு இடைவெளி 9)
//   • சந்தா சேமிப்பு: KV `RL` (rate-limit-இன் அதே namespace; `push:<uid>` key). KV இல்லையெனில் வசதி "இன்னும் இல்லை" (enabled:false).
//   • காலை 06:00 IST: இன்றைய பஞ்சாங்கம் (திதி · நட்சத்திரம் · நல்ல நேரம் · ராகு காலம்) + பயனரின் தாரா/சந்திராஷ்டமம்
//   • மாலை 18:00 IST: நாளைய விரதம்/பண்டிகை இருந்தால் மட்டும்
//   • சிறப்பு நாள் (2026-12-05, `prefs.special`): பிறந்தநாள் வாழ்த்து · ஜென்ம நட்சத்திர நாள் · திங்கள் வாரப் பலன் — special-days.js
//   • VAPID: public key (wrangler.toml var) + VAPID_PRIVATE_KEY (secret). பயனரின் பிறப்பு விவரம் முழுவதும் சேமிக்கப்படுவதில்லை —
//     அறிவிப்புக்குத் தேவையான நட்சத்திர/ராசி எண், இடம் (தோராயம்), மொழி மட்டும்.
// ═══════════════════════════════════════════════════════════════════
// நூலகம் cron பாதையில் மட்டும் (dynamic import) — சோதனைகள் worker/node_modules இல்லாமலும் push.js-ஐ இறக்கலாம்; wrangler bundle-இல் சேரும்
const loadPush = () => import("@block65/webcrypto-web-push");
import { getTodayTranist, calcMuhurtham, calcTaraBala, civilNow, generateHoroscope, NAKSHATRAS, RASHIS } from "../../src/engine.js";
import { computeFestivals } from "./festivals.js";
import { computeVratham } from "./vratham.js";
import { specialItems, bdayOf } from "./special-days.js";

const KEY = (uid) => `push:${uid}`;
const TA_MONTHS = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
const WEEKDAY = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
const clamp = (v, n) => String(v || "").slice(0, n);

export const pushEnabled = (env) => !!(env.RL && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

export async function pushStatus(env, uid) {
  if (!pushEnabled(env)) return { enabled: false };
  const raw = await env.RL.get(KEY(uid));
  const rec = raw ? JSON.parse(raw) : null;
  return { enabled: true, publicKey: env.VAPID_PUBLIC_KEY, prefs: rec ? rec.prefs : null };
}

// body: { subscription: {endpoint, keys:{p256dh, auth}}, prefs: {morning, evening}, lang, geo: {lat, lon}, nakIdx, moonRashiIdx, name }
export async function pushSubscribe(env, uid, body) {
  if (!pushEnabled(env)) return { ok: false, error: "disabled" };
  const sub = body && body.subscription;
  if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return { ok: false, error: "bad subscription" };
  const prefs = { morning: !!(body.prefs && body.prefs.morning), evening: !!(body.prefs && body.prefs.evening), special: !!(body.prefs && body.prefs.special) };
  if (!prefs.morning && !prefs.evening && !prefs.special) { await env.RL.delete(KEY(uid)); return { ok: true, prefs }; }
  const lat = Number(body.geo && body.geo.lat), lon = Number(body.geo && body.geo.lon);
  const rec = {
    sub: { endpoint: clamp(sub.endpoint, 600), expirationTime: null, keys: { p256dh: clamp(sub.keys.p256dh, 200), auth: clamp(sub.keys.auth, 100) } },
    prefs, lang: ["ta", "en", "hi"].includes(body.lang) ? body.lang : "ta",
    geo: Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 } : { lat: 13.08, lon: 80.27 },
    nakIdx: Number.isInteger(body.nakIdx) && body.nakIdx >= 0 && body.nakIdx < 27 ? body.nakIdx : null,
    moonRashiIdx: Number.isInteger(body.moonRashiIdx) && body.moonRashiIdx >= 0 && body.moonRashiIdx < 12 ? body.moonRashiIdx : null,
    name: clamp(body.name, 40), bday: bdayOf(body.bday), updatedAt: Date.now(), // bday = "MM-DD" மட்டும் (சிறப்பு நாள் அறிவிப்புக்கு; ஆண்டு இல்லை)
  };
  await env.RL.put(KEY(uid), JSON.stringify(rec)); // காலாவதி இல்லை — பயனர் அணைக்கும் வரை
  return { ok: true, prefs };
}

export async function pushUnsubscribe(env, uid) {
  if (env.RL) await env.RL.delete(KEY(uid));
  return { ok: true };
}

// ── செய்தி உருவாக்கம் (தமிழ் மட்டும்; எண்/நேரம் engine-இலிருந்து) ──
const pad = (n) => String(n).padStart(2, "0");
const dateLine = (d) => `${d.getDate()} ${TA_MONTHS[d.getMonth()]}, ${WEEKDAY[d.getDay()]}`;

// திதி மாறும் நேரம் (2026-12-03 — "சரியான நேரத்துடன் திதி"): உதயத்திலிருந்து 30 மணி நேரத்துக்குள் திதி மாறும் நிமிடம் (panchang-lite.js dayPanchang-இன் அதே bisect)
export function tithiChangeTime(dateObj, lat, lon) {
  try {
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const hm = (m) => `${pad(Math.floor((m % 1440) / 60))}:${pad(m % 60)}`;
    const cache = new Map();
    const at = (min) => {
      const k = Math.round(min); if (cache.has(k)) return cache.get(k);
      const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate() + Math.floor(k / 1440));
      const h = generateHoroscope(iso(d), hm(k), lat, lon, true, "lahiri");
      const el = (((h.placements[1].fullLong - h.placements[0].fullLong) % 360) + 360) % 360;
      const r = { t: Math.floor(el / 12), name: h.tithi }; cache.set(k, r); return r;
    };
    const [sh, sm] = calcMuhurtham(dateObj, lat, lon).sunrise.split(":").map(Number);
    const start = sh * 60 + sm, s0 = at(start);
    let lo = start, hi = null;
    for (let m = start + 60; m <= start + 30 * 60; m += 60) { if (at(m).t !== s0.t) { hi = m; break; } lo = m; }
    if (hi == null) return null;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (at(mid).t === s0.t) lo = mid; else hi = mid; }
    return { time: hm(hi), nextDay: hi >= 1440, next: at(hi + 2).name };
  } catch (_) { return null; }
}

export function morningMessage(rec, now = civilNow()) {
  const { lat, lon } = rec.geo || { lat: 13.08, lon: 80.27 };
  const today = getTodayTranist(lat, lon, null, "lahiri");
  const mh = calcMuhurtham(today.dateObj, lat, lon);
  const tc = tithiChangeTime(today.dateObj, lat, lon);
  // 2026-12-04 (இணைப்பு ஆடிட்): திதி/நட்சத்திரம் = உதய காலம் (முகப்பு, தினப்பலன், "… வரை" நேரத்தின் அதே அடிப்படை) — முன்பு அனுப்பும் கணத்தின் (06:00) மதிப்பு
  try { const d0 = today.dateObj; const hs = generateHoroscope(`${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`, mh.sunrise, lat, lon, true, "lahiri"); if (hs && hs.tithi) { today.tithi = hs.tithi; today.nakshatra = hs.nakshatra; } } catch (_) { /* இப்போதைய மதிப்பு */ }
  const parts = [`${today.tithi}${tc ? ` (${tc.nextDay ? "மறுநாள் " : ""}${tc.time} வரை, பின் ${tc.next})` : ""} · ${today.nakshatra}`];
  if (mh.abhijit) parts.push(`நல்ல நேரம் ${mh.abhijit}`);
  parts.push(`ராகு காலம் ${mh.rahuKalam}`);
  let personal = "";
  const todayNak = NAKSHATRAS.indexOf(today.nakshatra);
  if (rec.nakIdx != null && todayNak >= 0) { const tb = calcTaraBala(rec.nakIdx, todayNak); if (tb && tb.mood === "bad") personal = ` · ${tb.name} — கவனம்`; else if (tb && tb.mood === "good") personal = ` · ${tb.name} — நல்லது`; }
  if (rec.moonRashiIdx != null) { const mr = RASHIS.indexOf(today.moonRashi); if (mr >= 0 && ((mr - rec.moonRashiIdx + 12) % 12) + 1 === 8) personal += " · உங்களுக்குச் சந்திராஷ்டமம்"; }
  return { title: `இன்றைய பஞ்சாங்கம் — ${dateLine(today.dateObj)}`, body: parts.join(" · ") + personal, url: "/?open=daily", tag: "jn-morning" };
}

// நாளைய விரதம் / பண்டிகை — இல்லையெனில் null
export function eveningMessage(now = civilNow()) {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const iso = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  const names = [];
  try { for (const f of computeFestivals(t.getFullYear())) if (f.iso === iso) names.push(f.name); } catch (_) { /* optional */ }
  try { for (const v of (computeVratham(t.getFullYear()).items || [])) if (v.date === iso) names.push(v.name + (v.note ? ` (${v.note})` : "")); } catch (_) { /* optional */ }
  if (!names.length) return null;
  return { title: `நாளை — ${dateLine(t)}`, body: names.join(" · "), url: "/?open=calendar", tag: "jn-evening" };
}

// ── அனுப்புதல் (cron) — kind: "morning" | "evening". 404/410 = சந்தா காலாவதி → நீக்கு ──
export async function sendScheduled(env, kind, ctx) {
  if (!pushEnabled(env)) return { sent: 0, skipped: "disabled" };
  const vapid = { subject: env.VAPID_SUBJECT || "https://www.sathyaastro.com", publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  const { buildPushPayload } = await loadPush();
  const evening = kind === "evening" ? eveningMessage() : null;
  if (kind === "evening" && !evening) return { sent: 0, skipped: "no special tomorrow" };
  let cursor, sent = 0, removed = 0, failed = 0;
  do {
    const page = await env.RL.list({ prefix: "push:", cursor, limit: 500 });
    cursor = page.list_complete ? undefined : page.cursor;
    for (const k of page.keys) {
      const raw = await env.RL.get(k.name); if (!raw) continue;
      let rec; try { rec = JSON.parse(raw); } catch (_) { continue; }
      if (!rec.prefs) continue;
      // காலை: பஞ்சாங்கம் (morning) + சிறப்பு நாள் (special: பிறந்தநாள் / ஜென்ம நட்சத்திரம் / திங்கள் வாரப் பலன்) — தனித்தனி அறிவிப்பு
      const msgs = kind === "morning"
        ? [...(rec.prefs.morning ? [morningMessage(rec)] : []), ...(rec.prefs.special ? (() => { try { return specialItems(rec, civilNow()); } catch (_) { return []; } })().map(({ title, body, url, tag }) => ({ title, body, url, tag })) : [])]
        : rec.prefs.evening ? [evening] : [];
      for (const msg of msgs) {
        try {
          const payload = await buildPushPayload({ data: msg, options: { ttl: 6 * 3600, urgency: "normal", topic: msg.tag } }, rec.sub, vapid);
          const res = await fetch(rec.sub.endpoint, payload);
          if (res.status === 404 || res.status === 410) { await env.RL.delete(k.name); removed++; break; }
          else if (res.ok) sent++; else failed++;
        } catch (_) { failed++; }
      }
    }
  } while (cursor);
  return { sent, removed, failed };
}

// ── ஒரு பயனருக்கு மட்டும் (2026-12-05 — மனித ஜோதிடர் பாலம்: ஜோதிடருக்குப் புதிய அரட்டைக் கோரிக்கை) ──
// அந்தப் பயனர் கணக்குப் பக்கத்தில் அறிவிப்பை இயக்கியிருந்தால் மட்டும்; தோல்வி அமைதியாக (best-effort).
export async function sendPushTo(env, uid, msg) {
  try {
    if (!pushEnabled(env) || !uid) return false;
    const raw = await env.RL.get(KEY(uid)); if (!raw) return false;
    const rec = JSON.parse(raw); if (!rec || !rec.sub) return false;
    const vapid = { subject: env.VAPID_SUBJECT || "https://www.sathyaastro.com", publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
    const { buildPushPayload } = await loadPush();
    const payload = await buildPushPayload({ data: msg, options: { ttl: 120, urgency: "high", topic: msg.tag || "jn-bridge" } }, rec.sub, vapid);
    const res = await fetch(rec.sub.endpoint, payload);
    return res.ok;
  } catch (_) { return false; }
}
