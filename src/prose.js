// ═══════════════════════════════════════════════════════════════════
// நிர்ணய கணிப்பு உரை (engine உருவாக்கும் தமிழ் வாக்கியங்கள்) → தேர்ந்த மொழி (வழி A பகுதி 2).
// pr(text): உடனே cache-இல் உள்ள மொழிபெயர்ப்பு அல்லது தமிழ் மூலம் (fallback). தமிழ் மூலம் என்றால்
// அதைப் பின்னணியில் worker-க்கு அனுப்பி மொழிபெயர்த்து, வந்ததும் மீண்டும் வரைகிறது (useProse).
// - cache: நினைவகம் + localStorage (jn_prose_<lang>). ஒருமுறை மொழிபெயர்த்தால் மீண்டும் அழைக்காது.
// - எந்தப் பிழையிலும் தமிழ் மூலமே தெரியும்; UI ஒருபோதும் தடைபடாது.
// - தமிழ் (ta) மொழியில் pr() எதையும் மாற்றாது / அழைக்காது.
// ═══════════════════════════════════════════════════════════════════
import { useReducer, useEffect } from "react";
import { getLang, useLang } from "./i18n/index.js";
import { apiTranslate } from "./api.js";

const hasTamil = (s) => /[஀-௿]/.test(s);
const C = new Map();              // "lang\u0000text" → translated
const loaded = new Set();         // எந்த மொழிகள் localStorage-இலிருந்து ஏற்றப்பட்டன
const subs = new Set();           // re-render callbacks
let pending = new Set();          // மொழிபெயர்க்க வேண்டிய தமிழ் உரைகள்
const inflight = new Set();       // அனுப்பப்பட்டு பதில் வராதவை (மீண்டும் அனுப்பாமல் இருக்க)
let timer = null;

function hydrate(lang) {
  if (loaded.has(lang)) return; loaded.add(lang);
  try {
    const o = JSON.parse(localStorage.getItem("jn_prose_" + lang) || "{}");
    for (const k in o) C.set(lang + "\u0000" + k, o[k]);
  } catch (_) { /* ignore */ }
}
function persist(lang) {
  try {
    const o = {}; const pre = lang + "\u0000";
    for (const [k, v] of C) if (k.startsWith(pre)) o[k.slice(pre.length)] = v;
    // அளவைக் கட்டுப்படுத்த: அதிகபட்சம் ~1200 உள்ளீடு
    const keys = Object.keys(o); if (keys.length > 1200) for (const k of keys.slice(0, keys.length - 1200)) delete o[k];
    localStorage.setItem("jn_prose_" + lang, JSON.stringify(o));
  } catch (_) { /* storage full/unavailable — நினைவகம் மட்டும் */ }
}
function flush(lang) {
  timer = null;
  const texts = [...pending]; pending = new Set();
  if (!texts.length) return;
  texts.forEach((t) => inflight.add(lang + "\u0000" + t));
  (async () => {
    let any = false;
    for (let i = 0; i < texts.length; i += 60) {
      const chunk = texts.slice(i, i + 60);
      const tr = await apiTranslate(chunk, lang);                 // பிழையில் மூலமே திரும்பும்
      chunk.forEach((t, j) => { const v = tr[j]; if (v && v !== t) { C.set(lang + "\u0000" + t, v); any = true; } inflight.delete(lang + "\u0000" + t); });
    }
    if (any) { persist(lang); subs.forEach((fn) => fn()); }
  })();
}

/** தமிழ் உரை → தேர்ந்த மொழி (cache) அல்லது தமிழ் மூலம். தேவைப்பட்டால் பின்னணி மொழிபெயர்ப்பைத் தூண்டும். */
export function pr(text) {
  const lang = getLang();
  if (lang === "ta" || text == null) return text;
  const s = String(text);
  if (!s.trim() || !hasTamil(s)) return s;
  hydrate(lang);
  const hit = C.get(lang + "\u0000" + s);
  if (hit != null) return hit;
  if (inflight.has(lang + "\u0000" + s)) return s;
  pending.add(s);
  if (!timer) timer = setTimeout(() => flush(lang), 140);
  return s;                                                       // மொழிபெயர்க்கும் வரை தமிழ்
}

/** React hook — பின்னணி மொழிபெயர்ப்பு வந்ததும் கூறு மீண்டும் வரையும். pr-ஐத் திருப்பும். */
export function useProse() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => { subs.add(force); return () => subs.delete(force); }, []);
  return pr;
}

// ═══════════════════════════════════════════════════════════════════
// பக்கம் முழுவதும் மொழிபெயர்ப்பு (2026-12-01 — en/hi கட்டம் 2): React வரைந்த பின் DOM-இன் தமிழ் text node-களை
// pr() வழியே மொழிபெயர்த்து அந்த node-இலேயே மாற்றும். t() அகராதி வாசகங்கள் ஏற்கனவே அந்த மொழியில் இருப்பதால்
// தொடப்படா; engine/worker தந்த தமிழ் (பலன், காரணி, யோகம், பரிகாரம், கருவி உரை) எல்லாம் இதன் வழியே.
// - தவிர்க்க: `data-no-tx` உள்ள பகுதி (மொழிப் பட்டியல், சின்னம்), SVG (சக்கரச் சுருக்கப் பெயர்கள்), input/textarea, 2 எழுத்துக்குக் குறைவு.
// - தமிழ்க்குத் திரும்பினால் மூலம் மீட்கப்படும் (ORIG). React அதே text-ஐ மீண்டும் எழுதினால் மீண்டும் மொழிபெயர்க்கும்.
// ═══════════════════════════════════════════════════════════════════
const ORIG = new WeakMap();          // text node → தமிழ் மூலம்
let domRoot = null, domTimer = null;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "NOSCRIPT"]);
function scanDom() {
  domTimer = null;
  if (!domRoot) return;
  const lang = getLang();
  const walker = document.createTreeWalker(domRoot, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const p = n.parentElement; if (!p) continue;
    if (SKIP_TAGS.has(p.tagName) || p.closest("svg,[data-no-tx]")) continue;
    const cur = n.nodeValue;
    if (lang === "ta") { const o = ORIG.get(n); if (o != null) { if (cur !== o && !hasTamil(cur)) n.nodeValue = o; ORIG.delete(n); } continue; }
    let src = ORIG.get(n);
    if (hasTamil(cur)) { if (cur.trim().length <= 2) continue; src = cur; ORIG.set(n, src); }
    if (src == null) continue;
    const tr = pr(src);
    if (tr !== src && n.nodeValue !== tr) n.nodeValue = tr;
  }
}
function scheduleScan() { if (!domTimer) domTimer = setTimeout(scanDom, 60); }
/** main.jsx-இல் ஒரு முறை: React root-இன் கீழ் எல்லா தமிழ் உரையையும் தேர்ந்த மொழிக்கு. தமிழில் எதுவும் செய்யாது. */
export function installDomTranslator(root) {
  if (domRoot || typeof MutationObserver === "undefined") return;
  domRoot = root || document.body;
  new MutationObserver(scheduleScan).observe(domRoot, { childList: true, subtree: true, characterData: true });
  subs.add(scheduleScan);              // மொழிபெயர்ப்பு வந்ததும்
  scheduleScan();
}
/** மொழி மாற்றத்தின் பின் (useLang listener வழி) — tag மாறாமல் இருந்த node-களையும் மாற்ற. */
export function useDomTranslator() {
  const { lang } = useLang();
  useEffect(() => { scheduleScan(); const id = setTimeout(scanDom, 400); return () => clearTimeout(id); }, [lang]);
}
