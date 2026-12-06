// உரிமங்கள் (2026-12-02) — அறிக்கை/ஆழ்பகுதி வாங்கியதன் சான்று (சேவையகம் கையொப்பமிட்ட token). சாதனத்தில் `jn_licenses` + கணக்கின் Firestore ஆவணத்தில் பிரதி.
// உரிமம் = பொருள் + ஜாதகக் குறி (products.js) — அதே பிறப்பு விவரத்துக்கு எந்தச் சாதனத்திலும். எல்லா API அழைப்பிலும் token-கள் `lic` ஆகச் செல்லும் (api.js post).
import { hasLicense } from "./products.js";
import { saveLicensesCloud, loadLicensesCloud } from "./firebase.js";

const KEY = "jn_licenses";
let cache = null;
const listeners = new Set();
const notify = () => { for (const f of listeners) { try { f(); } catch (_) { /* ignore */ } } };
export const onLicenses = (f) => { listeners.add(f); return () => listeners.delete(f); };

export function getLicenses() {
  if (cache) return cache;
  try { const arr = JSON.parse(localStorage.getItem(KEY) || "[]"); cache = Array.isArray(arr) ? arr : []; } catch (_) { cache = []; }
  return cache;
}
export const licenseTokens = () => getLicenses().map((l) => l.token).filter(Boolean).slice(0, 20);
export const hasLic = (want, key) => hasLicense(getLicenses(), want, key);

function persist(list, cloud = true) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (_) { /* ignore */ }
  if (cloud) saveLicensesCloud(list).catch(() => {});
  notify();
}
export function addLicense(l) {
  const cur = getLicenses();
  if (cur.some((x) => x.token === l.token)) return;
  persist([...cur, { product: l.product, key: l.key, token: l.token, paymentId: l.paymentId || "", ...(l.exp ? { exp: l.exp } : {}), at: new Date().toISOString() }]);
}
// கணக்கு தயாரானதும்: மேகப் பிரதியுடன் இணை (இரு பக்கமும் சேர்த்து)
export async function syncLicensesCloud() {
  const cloud = await loadLicensesCloud();
  if (!Array.isArray(cloud)) return;
  const cur = getLicenses();
  const seen = new Set(cur.map((l) => l.token));
  const merged = [...cur, ...cloud.filter((l) => !seen.has(l.token))];
  if (merged.length !== cur.length) persist(merged, false);
  if (cloud.length !== merged.length) saveLicensesCloud(merged).catch(() => {});
}
export function clearLicenses() { persist([], false); }
