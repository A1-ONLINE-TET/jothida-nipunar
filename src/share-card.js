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
export async function renderShareCard({ title, subtitle, headline, headlineTone = "", rows = [], footer = "www.sathyaastro.com" }) {
  const logo = await loadLogo();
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
  ctx.fillStyle = MUTED; ctx.font = `600 34px ${FONT}`; ctx.fillText("Sathya Astro", PAD, H - 60);
  ctx.textAlign = "right"; ctx.fillStyle = ORANGE; ctx.fillText(footer, W - PAD, H - 60); ctx.textAlign = "left";
  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}

// படமாகப் பகிர முடிந்தால் படம் + உரை; இல்லையேல் உரை (system share → WhatsApp இணைப்பு)
export async function shareCardOrText(card, text) {
  const title = card.title || "Sathya Astro";
  try {
    if (navigator.share && navigator.canShare) {
      const blob = await renderShareCard(card);
      if (blob) {
        const file = new File([blob], "sathya-astro.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title, text }); return true; }
      }
    }
  } catch (e) { if (e && e.name === "AbortError") return true; /* else fall through to text */ }
  try { if (navigator.share) { await navigator.share({ title, text }); return true; } } catch (e) { if (e && e.name === "AbortError") return true; }
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  return false;
}
