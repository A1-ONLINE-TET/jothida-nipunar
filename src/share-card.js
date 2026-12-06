// பகிரும் படம் (2026-12-02): தினப்பலன் / இன்றைய பஞ்சாங்கத்தை ஒரு அட்டைப் படமாக வரைந்து (canvas, சாதனத்திலேயே)
// கைபேசியின் share sheet-இல் (WhatsApp முதலியன) படமாகப் பகிரும். படம் பகிர முடியாத சாதனத்தில் அதே உரை பகிரப்படும்.
// செயலியின் காவித் தோற்றம்; சின்னம் /logo/sathya-astro.webp (சதுர badge 328×328, 2026-12-04); கீழே www.sathyaastro.com. engine/சேவையகம் தொடர்பு இல்லை.
const W = 1080, PAD = 72;
const ORANGE = "#f07a1f", DEEP = "#d9610e", INK = "#1b3a6b", MUTED = "#5a6478", GOOD = "#1e7d32", BAD = "#d32f2f";
const FONT = '"Noto Sans Tamil", "Noto Sans Tamil UI", "Latha", "Nirmala UI", "Mukta Malar", system-ui, sans-serif';

function loadLogo() {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "/logo/sathya-astro.webp";
    } catch (_) { resolve(null); }
  });
}

// text wrap — ஒரு வரியில் அடங்காத உரையை சொற்களாகப் பிரித்து
function wrap(ctx, text, maxW) {
  const words = String(text || "").split(/\s+/);
  const lines = []; let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * rows: [{ label, value, tone: "good"|"bad"|"" }] — ஒவ்வொன்றும் ஒரு வரி; label இல்லாமலும் இருக்கலாம்.
 * returns Blob (image/png)
 */
export async function renderShareCard({ title, subtitle, headline, headlineTone = "", rows = [], footer = "www.sathyaastro.com", format = "" }) {
  const logo = await loadLogo();
  if (format === "status") return renderStatus({ logo, title, subtitle, headline, headlineTone, rows, footer });
  // உயரம் உள்ளடக்கத்துக்கு ஏற்ப
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = `500 40px ${FONT}`;
  const rowLines = rows.map((r) => wrap(probe, (r.label ? r.label + ": " : "") + (r.value || ""), W - PAD * 2));
  probe.font = `700 52px ${FONT}`;
  const headLines = headline ? wrap(probe, headline, W - PAD * 2) : [];
  const H = 250 + headLines.length * 70 + (headLines.length ? 10 : 0) + rowLines.reduce((s, l) => s + l.length * 56 + 26, 0) + 110;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  // பின்னணி
  ctx.fillStyle = "#fff7f0"; ctx.fillRect(0, 0, W, H);
  // தலைப்புப் பட்டை (காவி gradient)
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, ORANGE); g.addColorStop(1, DEEP);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 200);
  if (logo) { const w = 112, h = 112; ctx.save(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(PAD, 100 - h / 2 - 8, w + 16, h + 16, 16); ctx.fill(); ctx.drawImage(logo, PAD + 8, 100 - h / 2, w, h); ctx.restore(); }
  ctx.fillStyle = "#fff"; ctx.textBaseline = "middle";
  ctx.font = `800 54px ${FONT}`; ctx.fillText(title || "", PAD + 150, 82);
  ctx.font = `500 34px ${FONT}`; ctx.fillText(subtitle || "", PAD + 150, 136);
  // முடிவு வரி
  let y = 260;
  if (headLines.length) {
    ctx.fillStyle = headlineTone === "good" ? GOOD : headlineTone === "bad" ? BAD : INK;
    ctx.font = `700 52px ${FONT}`;
    for (const l of headLines) { ctx.fillText(l, PAD, y); y += 70; }
    y += 10;
  }
  // வரிகள்
  rows.forEach((r, i) => {
    const lines = rowLines[i];
    const tone = r.tone === "good" ? GOOD : r.tone === "bad" ? BAD : INK;
    // வண்ணப் புள்ளி
    ctx.fillStyle = tone; ctx.beginPath(); ctx.arc(PAD + 10, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tone; ctx.font = `500 40px ${FONT}`;
    lines.forEach((l, k) => { ctx.fillText(l, PAD + 40, y); y += 56; if (k === lines.length - 1) y += 26; });
  });
  // கீழ்ப்பட்டை
  ctx.fillStyle = "#fff7ec"; ctx.fillRect(0, H - 120, W, 120);
  ctx.fillStyle = MUTED; ctx.font = `600 34px ${FONT}`; ctx.fillText("தமிழ் நண்பன் அஸ்ட்ரோ", PAD, H - 60);
  ctx.textAlign = "right"; ctx.fillStyle = ORANGE; ctx.fillText(footer, W - PAD, H - 60); ctx.textAlign = "left";
  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}

// WhatsApp status அளவு (1080×1920, 9:16 — 2026-12-05): மேலே காவிப் பட்டை + பெரிய சின்னம், நடுவில் முடிவு + வரிகள் (பெரிய எழுத்து), கீழே இணையதளம்.
// வரிகள் அதிகமெனில் எழுத்தளவு தானாகக் குறையும் (≥34px) — எல்லாம் ஒரே திரையில்.
function renderStatus({ logo, title, subtitle, headline, headlineTone, rows, footer }) {
  const H = 1920, top = 420, bottom = 200;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#fff7f0"); bg.addColorStop(1, "#ffeedd");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, ORANGE); g.addColorStop(1, DEEP);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, top - 40); ctx.quadraticCurveTo(W / 2, top + 40, 0, top - 40); ctx.closePath(); ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (logo) { const s = 150; ctx.save(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(W / 2 - s / 2 - 10, 50, s + 20, s + 20, 24); ctx.fill(); ctx.drawImage(logo, W / 2 - s / 2, 60, s, s); ctx.restore(); }
  ctx.fillStyle = "#fff"; ctx.font = `800 60px ${FONT}`; ctx.fillText(title || "", W / 2, 270);
  ctx.font = `500 38px ${FONT}`; ctx.fillText(subtitle || "", W / 2, 336);
  ctx.textAlign = "left";
  // உள்ளடக்க அளவுக்கு ஏற்ற எழுத்தளவு
  const avail = H - top - bottom - 80;
  let fs = 50, hs = 62, heads, lines;
  for (;;) {
    ctx.font = `700 ${hs}px ${FONT}`; heads = headline ? wrap(ctx, headline, W - PAD * 2) : [];
    ctx.font = `500 ${fs}px ${FONT}`; lines = rows.map((r) => wrap(ctx, (r.label ? r.label + ": " : "") + (r.value || ""), W - PAD * 2 - 50));
    const need = heads.length * hs * 1.35 + (heads.length ? 40 : 0) + lines.reduce((a, l) => a + l.length * fs * 1.4 + fs * 0.6, 0);
    if (need <= avail || fs <= 34) break;
    fs -= 2; hs = Math.max(44, hs - 2);
  }
  const need = heads.length * hs * 1.35 + (heads.length ? 40 : 0) + lines.reduce((a, l) => a + l.length * fs * 1.4 + fs * 0.6, 0);
  let y = top + 40 + Math.max(0, (avail - need) / 2);
  if (heads.length) {
    ctx.fillStyle = headlineTone === "good" ? GOOD : headlineTone === "bad" ? BAD : INK; ctx.font = `700 ${hs}px ${FONT}`; ctx.textAlign = "center";
    for (const l of heads) { ctx.fillText(l, W / 2, y + hs / 2); y += hs * 1.35; }
    ctx.textAlign = "left"; y += 40;
  }
  rows.forEach((r, i) => {
    const tone = r.tone === "good" ? GOOD : r.tone === "bad" ? BAD : INK;
    ctx.fillStyle = tone; ctx.beginPath(); ctx.arc(PAD + 14, y + fs * 0.55, 11, 0, Math.PI * 2); ctx.fill();
    ctx.font = `500 ${fs}px ${FONT}`;
    for (const l of lines[i]) { ctx.fillText(l, PAD + 50, y + fs * 0.55); y += fs * 1.4; }
    y += fs * 0.6;
  });
  ctx.fillStyle = "#fff"; ctx.fillRect(0, H - bottom, W, bottom);
  ctx.fillStyle = ORANGE; ctx.fillRect(0, H - bottom, W, 6);
  ctx.textAlign = "center"; ctx.fillStyle = MUTED; ctx.font = `600 38px ${FONT}`; ctx.fillText("தமிழ் நண்பன் அஸ்ட்ரோ", W / 2, H - bottom + 70);
  ctx.fillStyle = ORANGE; ctx.font = `700 44px ${FONT}`; ctx.fillText(footer, W / 2, H - bottom + 130);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}

// பகிர்வு உரையின் கீழ் இணையதள இணைப்பு — பயனரின் பரிந்துரைக் குறியீடு இருந்தால் அதனுடன் (`jn_ref_link`, கணக்குப் பக்கப் பரிந்துரை அட்டை சேமிக்கும்)
export function withSiteLink(text) {
  const t = String(text || "");
  if (/sathyaastro\.com/.test(t)) return t;
  let link = "https://www.sathyaastro.com";
  try { const r = localStorage.getItem("jn_ref_link"); if (r && /^https:\/\/www\.sathyaastro\.com\/\?ref=[A-Z2-9]{4,12}$/.test(r)) link = r; } catch (_) { /* ignore */ }
  return `${t}\n${link}`;
}

// படமாகப் பகிர முடிந்தால் படம் + உரை; இல்லையேல் உரை (system share → WhatsApp இணைப்பு)
export async function shareCardOrText(card, text0) {
  const title = card.title || "தமிழ் நண்பன் அஸ்ட்ரோ";
  const text = withSiteLink(text0);
  try {
    if (navigator.share && navigator.canShare) {
      const blob = await renderShareCard(card);
      if (blob) {
        const file = new File([blob], "tamil-nanban-astro.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title, text }); return true; }
      }
    }
  } catch (e) { if (e && e.name === "AbortError") return true; /* else fall through to text */ }
  try { if (navigator.share) { await navigator.share({ title, text }); return true; } } catch (e) { if (e && e.name === "AbortError") return true; }
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  return false;
}
