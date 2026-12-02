// கைபேசி அறிவிப்புகள் — client பக்கம் (2026-12-02). சேவை worker (sw.js) வழியே சந்தா; சேவையகம் (`/api/push/*`) சேமித்து cron-இல் அனுப்பும்.
import { apiPushStatus, apiPushSubscribe, apiPushUnsubscribe } from "./api.js";

const b64uToBytes = (s) => { const pad = "=".repeat((4 - (s.length % 4)) % 4); const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function pushStatus() {
  try { return await apiPushStatus(); } catch (_) { return { enabled: false }; }
}

// prefs: { morning, evening }; extra: { lang, geo, nakIdx, moonRashiIdx, name }
export async function enablePush(prefs, extra, publicKey) {
  if (!pushSupported()) return { ok: false, error: "unsupported" };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, error: "denied" };
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(publicKey) });
  const json = sub.toJSON();
  return apiPushSubscribe({ subscription: { endpoint: json.endpoint, keys: json.keys }, prefs, ...extra });
}

export async function disablePush() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (_) { /* ignore */ }
  return apiPushUnsubscribe();
}
