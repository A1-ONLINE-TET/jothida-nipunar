// PWA நிறுவல் (2026-12-03 — உரிமையாளர்: "வெப்சைட்டில் திறக்கும்போது PWA மொபைலில் install ஆகவில்லை; யார் கிளிக் செய்தாலும் install ஆக வேண்டும்").
// `beforeinstallprompt` event-ஐ React ஏற்றும் முன்பே பிடித்து வைத்து (`captureInstallPrompt`, main.jsx-இல் ஒரு முறை), முகப்பின்
// "செயலியாக நிறுவு" அட்டையின் ஒரே தட்டலில் உலாவியின் install prompt-ஐத் திறக்கிறது. iOS Safari-இல் prompt இல்லை —
// "பகிர் → முகப்புத் திரையில் சேர்" வழிமுறை மட்டும். ஏற்கனவே நிறுவிய (standalone / Android app) நிலையில் அட்டை வராது.
import { useEffect, useState } from "react";

let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => { try { fn(); } catch (_) { /* ignore */ } });

export function captureInstallPrompt() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; notify(); });
  window.addEventListener("appinstalled", () => { deferred = null; try { localStorage.setItem("jn_installed", "1"); } catch (_) { /* ignore */ } notify(); });
}

export function isStandalone() {
  try {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
    if (navigator.standalone === true) return true;
    if (/^android-app:\/\//.test(document.referrer || "")) return true;
    if (sessionStorage.getItem("jn_twa") === "1") return true;
  } catch (_) { /* ignore */ }
  return false;
}

export function isIosSafari() {
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

const DISMISS_KEY = "jn_install_dismiss";
const DISMISS_DAYS = 7;
function dismissedRecently() {
  try { const t = Number(localStorage.getItem(DISMISS_KEY) || 0); return t && Date.now() - t < DISMISS_DAYS * 864e5; } catch (_) { return false; }
}

// { mode: "prompt" | "ios" | null, install(), dismiss() }
export function useInstall() {
  const [, tick] = useState(0);
  useEffect(() => { const fn = () => tick((n) => n + 1); listeners.add(fn); return () => listeners.delete(fn); }, []);
  const [hidden, setHidden] = useState(() => dismissedRecently());
  let mode = null;
  try {
    if (!hidden && !isStandalone() && localStorage.getItem("jn_installed") !== "1") {
      if (deferred) mode = "prompt";
      else if (isIosSafari()) mode = "ios";
    }
  } catch (_) { mode = null; }
  const install = async () => {
    if (!deferred) return false;
    const ev = deferred;
    try {
      ev.prompt();
      const res = await ev.userChoice;
      if (res && res.outcome === "accepted") { deferred = null; notify(); return true; }
    } catch (_) { /* ignore */ }
    return false;
  };
  const dismiss = () => { try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (_) { /* ignore */ } setHidden(true); };
  return { mode, install, dismiss };
}
