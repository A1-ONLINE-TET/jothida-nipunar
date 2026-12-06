// நண்பர் பரிந்துரை — client (2026-12-05). `?ref=CODE` இணைப்பில் வந்தவரின் குறியீட்டைச் சாதனத்தில் வைத்து, கணக்கு தயாரானதும் ஒருமுறை சேவையகத்தில் பதியும்.
// பரிசு (இருவருக்கும் பணப்பை வரவு) சேவையகம் தரும் — நண்பர் முதல் முறை உண்மைக் கட்டணம் செலுத்திய பின் மட்டும் (worker/src/bridge.js `realPaid`, products.js `REFERRAL`).
import { apiBridge } from "./api.js";

const KEY = "jn_ref", DONE = "jn_ref_done";
const CODE_RE = /^[A-Z2-9]{6}$/;

// main.jsx-இல் React-க்கு முன் — URL-இலிருந்து param நீக்கம் (பகிர்ந்த இணைப்பு மீண்டும் பகிரப்படாமல்)
export function captureReferral() {
  try {
    const sp = new URLSearchParams(window.location.search);
    if (!sp.has("ref")) return;
    const code = String(sp.get("ref") || "").toUpperCase();
    if (CODE_RE.test(code) && !localStorage.getItem(DONE)) localStorage.setItem(KEY, code);
    sp.delete("ref");
    const q = sp.toString();
    window.history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : "") + window.location.hash);
  } catch (_) { /* ignore */ }
}

// கணக்கு தயாரானதும் (App.jsx onUser) — பதில் வந்தால் மட்டும் முடிவு; பாலம் இயக்கத்தில் இல்லையேல் குறியீடு காத்திருக்கும்
export async function claimReferral() {
  let code = null;
  try { code = localStorage.getItem(KEY); } catch (_) { return null; }
  if (!code) return null;
  try {
    const r = await apiBridge("refClaim", { code });
    try { localStorage.removeItem(KEY); localStorage.setItem(DONE, (r && r.status) || "done"); } catch (_) { /* ignore */ }
    return r;
  } catch (_) { return null; }
}
