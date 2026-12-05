// தோற்றம் (2026-12-05): இருண்ட தோற்றம் + எழுத்து அளவு — சாதனத்தில் மட்டும் (`jn_theme`, `jn_font`).
// இருண்ட தோற்றம் = முழுப் பக்கத்துக்கும் invert + hue-rotate (நிறங்கள் அதே பொருள்; படங்கள்/canvas மீண்டும் திருப்பப்படும் — index.html CSS);
// எழுத்து அளவு = #root zoom (inline px எழுத்தளவுகளும் விகிதத்தில் பெரிதாகும்; அமைப்பு அகலத்துக்குள் மடங்கும்).
// PDF சாளரங்கள், பகிர்வுப் படங்கள் (canvas, திரைக்கு வெளியே) இதனால் மாறாது.
const TKEY = "jn_theme", FKEY = "jn_font";
export const FONT_SCALES = { s: 0.92, m: 1, l: 1.12, xl: 1.25 };
const read = (k) => { try { return localStorage.getItem(k) || ""; } catch (_) { return ""; } };

export function getAppearance() {
  const f = read(FKEY);
  return { dark: read(TKEY) === "dark", font: FONT_SCALES[f] ? f : "m" };
}

export function applyAppearance(a = getAppearance()) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("jn-dark", !!a.dark);
  root.style.setProperty("--jn-zoom", String(FONT_SCALES[a.font] || 1));
  root.dataset.font = a.font;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", a.dark ? "#14100c" : "#f07a1f");
}

export function setAppearance(patch) {
  const next = { ...getAppearance(), ...patch };
  try {
    if (next.dark) localStorage.setItem(TKEY, "dark"); else localStorage.removeItem(TKEY);
    if (next.font && next.font !== "m") localStorage.setItem(FKEY, next.font); else localStorage.removeItem(FKEY);
  } catch (_) { /* ignore */ }
  applyAppearance(next);
  return next;
}
