// ═══════════════════════════════════════════════════════════════════
// இந்தச் சாதனத்தின் அடையாள எண் (2026-12-06) — ஒருமுறை உருவாகும் சீரற்ற 128-bit எண் (`jn_device`), எல்லா API அழைப்பிலும்
// `X-Device-Id`. சேவையகம் (worker/src/device-lock.js) ஒரு கைபேசி எண்ணை முதலில் உள்நுழைந்த சாதனத்துடன் பிணைக்கும்.
// தனிப்பட்ட தகவல் எதுவும் இதில் இல்லை (கருவி விவரம்/IMEI அல்ல). "என் தரவை நீக்கு" இதை நீக்காது — அதே சாதனம் அதே எண்.
// ═══════════════════════════════════════════════════════════════════
const KEY = "jn_device";
let mem = "";

function fresh() {
  const b = new Uint8Array(16);
  (globalThis.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach((_, i) => { b[i] = Math.floor(Math.random() * 256); });
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export function deviceId() {
  try {
    const v = localStorage.getItem(KEY) || "";
    if (/^[a-f0-9]{32}$/.test(v)) return v;
    const n = mem || fresh();
    localStorage.setItem(KEY, n);
    mem = n;
    return n;
  } catch (_) {
    if (!mem) mem = fresh();   // தனிப்பட்ட உலாவல் / சேமிப்பு இல்லை — இந்த அமர்வுக்கு மட்டும்
    return mem;
  }
}
