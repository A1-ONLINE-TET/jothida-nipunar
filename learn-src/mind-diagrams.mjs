// நிலை 8 (மனமும் ஜோதிடமும்) பாடங்களின் வரைபடங்கள் — நிலையான SVG, ஒரே வண்ண மொழி
// (சாதகம் பச்சை · கவனம் சிவப்பு · நடுநிலை தங்கம் · லக்னம்/முதன்மை காவி · மனம் ஊதா — பாடப் பெட்டி `mind` அதே ஊதா).
const FONT = "'Noto Sans Tamil','Latha',sans-serif";
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const open = (W, H, label) => `<svg class="dg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" font-family="${FONT}">`;
const TONE = {
  good: ["#eaf5ef", "#2e7d5b", "#1f5e43"],
  care: ["#fbeeed", "#c0564f", "#8a3a35"],
  mid: ["#f8f3e6", "#c9b27a", "#7d6a3f"],
  main: ["#fff2e8", "#e8641a", "#b2471a"],
  mind: ["#f4f1fa", "#5b4b8a", "#4a3b78"],
  info: ["#f5f7fb", "#9aa8c0", "#3b4a66"],
};

/** உரையைப் பெட்டி அகலத்துக்குச் சொல் எல்லையில் மடக்கு (தமிழ் எழுத்தின் சராசரி அகலம் ≈ 0.6 × எழுத்தளவு). */
function wrap(text, maxChars) {
  const words = String(text).split(" "), out = [];
  let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > maxChars) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) out.push(cur);
  return out;
}
/** பல வரி உரையை ஒரு பெட்டியில் மைய வைத்து எழுது (முதல் வரி தடித்தது). */
function boxText(x, y, w, h, lines, ink, sizes = [13.5, 12]) {
  const flat = [];
  lines.forEach((t, i) => {
    const fs = i === 0 ? sizes[0] : sizes[1];
    const cap = Math.max(6, Math.floor((w - 18) / (fs * 0.62)));
    wrap(t, cap).forEach((ln) => flat.push([ln, i === 0]));
  });
  const lh = 16.5, y0 = y + h / 2 - ((flat.length - 1) * lh) / 2 + 4.5;
  return flat.map(([t, head], i) => `<text x="${x + w / 2}" y="${y0 + i * lh}" font-size="${head ? sizes[0] : sizes[1]}" fill="${ink}" font-weight="${head ? 800 : 500}" text-anchor="middle">${esc(t)}</text>`).join("");
}
function box(x, y, w, h, tone, lines, o = {}) {
  const [bg, st, ink] = TONE[tone];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 11}" fill="${bg}" stroke="${st}" stroke-width="${o.sw ?? 1.6}"/>` + boxText(x, y, w, h, lines, ink, o.sizes);
}
const defs = (id) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#6b7a94"/></marker></defs>`;
const arrow = (id, x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6b7a94" stroke-width="1.8" marker-end="url(#${id})"/>`;

/** மூன்று அடுக்குகள் — மேலிருந்து கீழ்: உறுதி குறைந்து செல்கிறது. layers = [{tone, title, sub, tag}] */
export function stackDiagram(layers, label, id = "st") {
  const W = 680, rowH = 78, gap = 10, H = layers.length * (rowH + gap) + 8;
  let s = open(W, H, label) + defs("ar" + id);
  layers.forEach((L, i) => {
    const y = 6 + i * (rowH + gap), inset = i * 26;
    s += box(20 + inset, y, W - 40 - inset * 2, rowH, L.tone, [L.title, L.sub], { sizes: [15, 12.5] });
    s += `<text x="${W - 30 - inset}" y="${y + 20}" font-size="11.5" fill="${TONE[L.tone][2]}" font-weight="700" text-anchor="end">${esc(L.tag)}</text>`;
    if (i < layers.length - 1) s += arrow("ar" + id, W / 2, y + rowH, W / 2, y + rowH + gap);
  });
  return s + `</svg>`;
}

/** வட்டச் சுழற்சி — நாலு/ஐந்து படிகள் ஒன்றையொன்று தூண்டுதல். nodes = [{tone, lines}] */
export function loopDiagram(nodes, centre, label, id = "lp") {
  const W = 680, H = 330, cx = W / 2, cy = H / 2, rx = 250, ry = 112, n = nodes.length, bw = 170, bh = 56;
  let s = open(W, H, label) + defs("ar" + id);
  const pos = nodes.map((_, i) => { const a = ((i / n) * 360 - 90) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  pos.forEach(([x, y], i) => {
    const [nx, ny] = pos[(i + 1) % n];
    const dx = nx - x, dy = ny - y, d = Math.hypot(dx, dy), k1 = 0.36, k2 = 0.64;
    s += arrow("ar" + id, x + dx * k1, y + dy * k1, x + dx * k2, y + dy * k2);
  });
  pos.forEach(([x, y], i) => { s += box(x - bw / 2, y - bh / 2, bw, bh, nodes[i].tone, nodes[i].lines, { sizes: [13, 11.5] }); });
  s += `<text x="${cx}" y="${cy - 2}" font-size="14" fill="#4a3b78" font-weight="800" text-anchor="middle">${esc(centre[0])}</text>`;
  if (centre[1]) s += `<text x="${cx}" y="${cy + 17}" font-size="12" fill="#6b7a94" text-anchor="middle">${esc(centre[1])}</text>`;
  return s + `</svg>`;
}

/** இடமிருந்து வலம் படிநிலை (நாலு படி). steps = [{tone, title, sub}] */
export function stepsDiagram(steps, label, id = "sp") {
  const W = 680, n = steps.length, gap = 26, bw = (W - 20 - gap * (n - 1)) / n, H = 150;
  let s = open(W, H, label) + defs("ar" + id);
  steps.forEach((st, i) => {
    const x = 10 + i * (bw + gap);
    s += `<circle cx="${x + 18}" cy="22" r="14" fill="${TONE[st.tone][1]}"/><text x="${x + 18}" y="27" font-size="14" fill="#fff" font-weight="800" text-anchor="middle">${i + 1}</text>`;
    s += box(x, 42, bw, 96, st.tone, [st.title, ...(Array.isArray(st.sub) ? st.sub : [st.sub])], { sizes: [13.5, 11.5] });
    if (i < n - 1) s += arrow("ar" + id, x + bw + 2, 90, x + bw + gap - 2, 90);
  });
  return s + `</svg>`;
}

/** நான்கு மனநிலை அட்டைகள் — cards = [{tone, title, lines[]}] (2×2) */
export function moodGrid(cards, label) {
  const W = 680, bw = 322, bh = 118, g = 12, H = bh * 2 + g + 8;
  let s = open(W, H, label);
  cards.forEach((c, i) => {
    const x = 10 + (i % 2) * (bw + g), y = 4 + Math.floor(i / 2) * (bh + g);
    s += box(x, y, bw, bh, c.tone, [c.title, ...c.lines], { sizes: [15, 12] });
  });
  return s + `</svg>`;
}

/** அறிவு–நம்பிக்கை வளைவு: தொடக்கத்தில் விரைவான ஏற்றம், பின் இறக்கம், பின் மெதுவான நிலைத்த உயர்வு. points = 5 நிலை பெயர்கள் */
export function confidenceCurve(stages, label) {
  const W = 680, H = 300, L = 54, R = 20, T = 20, B = 62, pw = W - L - R, ph = H - T - B;
  // கட்டுப்புள்ளிகள் (0..1): x = கற்ற அளவு, y = உணரும் நம்பிக்கை
  const P = [[0, 0.06], [0.14, 0.62], [0.3, 0.9], [0.5, 0.3], [0.72, 0.5], [1, 0.82]];
  const X = (u) => L + u * pw, Y = (v) => T + (1 - v) * ph;
  let d = `M${X(P[0][0])},${Y(P[0][1])}`;
  for (let i = 1; i < P.length; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], cx = (x0 + x1) / 2;
    d += ` C${X(cx)},${Y(y0)} ${X(cx)},${Y(y1)} ${X(x1)},${Y(y1)}`;
  }
  let s = open(W, H, label);
  s += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#9aa8c0" stroke-width="1.5"/><line x1="${L}" y1="${T + ph}" x2="${W - R}" y2="${T + ph}" stroke="#9aa8c0" stroke-width="1.5"/>`;
  s += `<text x="${L + 8}" y="${T + 8}" font-size="12" fill="#3b4a66" font-weight="700" text-anchor="start">நம்பிக்கை ↑</text>`;
  s += `<text x="${W - R}" y="${T + ph + 18}" font-size="12" fill="#3b4a66" font-weight="700" text-anchor="end">கற்ற அளவு →</text>`;
  s += `<path d="${d}" fill="none" stroke="#5b4b8a" stroke-width="3.2" stroke-linecap="round"/>`;
  const marks = [[0.02, 0], [0.14, 1], [0.3, 2], [0.5, 3], [0.9, 4]];
  const idx = [[P[0], 0], [P[1], 1], [P[2], 2], [P[3], 3], [P[5], 4]];
  idx.forEach(([[u, v], k]) => {
    const tone = k === 2 ? "care" : k === 4 ? "good" : "mind";
    s += `<circle cx="${X(u)}" cy="${Y(v)}" r="7" fill="${TONE[tone][1]}" stroke="#fff" stroke-width="2"/>`;
    const lab = stages[k];
    const pos = [
      [L + 4, T + ph + 30, "start"],   // தொடக்கம் — அச்சுக்குக் கீழே
      [X(u) + 16, Y(v) + 24, "start"], // விரைவான ஏற்றம் — வளைவுக்குக் கீழ்-வலம்
      [X(u), Y(v) - 32, "middle"],     // மிகை நம்பிக்கை — உச்சிக்கு மேலே
      [X(u), Y(v) + 26, "middle"],     // பள்ளம் — கீழே
      [X(u) + 4, Y(v) - 32, "end"],    // நிலைத்த தெளிவு — முனைக்கு மேலே
    ][k];
    s += `<text x="${pos[0]}" y="${pos[1]}" font-size="12.5" fill="${TONE[tone][2]}" font-weight="800" text-anchor="${pos[2]}">${esc(lab[0])}</text>`;
    s += `<text x="${pos[0]}" y="${pos[1] + 14}" font-size="11" fill="#6b7a94" text-anchor="${pos[2]}">${esc(lab[1])}</text>`;
  });
  return s + `</svg>`;
}

/** இருபக்க ஒப்பீடு — இடது: தவிர்க்க (சிவப்பு), வலது: சொல்ல (பச்சை). rows = [[இடது, வலது]] */
export function sayInsteadDiagram(rows, heads, label, id = "sy") {
  const W = 680, rh = 60, g = 10, top = 34, H = top + rows.length * (rh + g), bw = 296;
  let s = open(W, H, label) + defs("ar" + id);
  s += `<text x="${10 + bw / 2}" y="22" font-size="14" fill="#8a3a35" font-weight="800" text-anchor="middle">${esc(heads[0])}</text>`;
  s += `<text x="${W - 10 - bw / 2}" y="22" font-size="14" fill="#1f5e43" font-weight="800" text-anchor="middle">${esc(heads[1])}</text>`;
  rows.forEach(([a, b], i) => {
    const y = top + i * (rh + g);
    s += box(10, y, bw, rh, "care", [a], { sizes: [12.5, 12] });
    s += box(W - 10 - bw, y, bw, rh, "good", [b], { sizes: [12.5, 12] });
    s += arrow("ar" + id, 10 + bw + 4, y + rh / 2, W - 10 - bw - 4, y + rh / 2);
  });
  return s + `</svg>`;
}

/** கேள்வி–தீர்மானப் படிவம் (ஆம்/இல்லை கிளை). தரப்பட்ட கட்டமைப்புக்கு நெகிழ்வான சிறு வரைபடம்: root கேள்வி → இடது/வலது விளைவு. */
export function branchDiagram(q, yes, no, label, id = "br") {
  const W = 680, H = 250;
  let s = open(W, H, label) + defs("ar" + id);
  s += box(190, 10, 300, 62, "mind", q);
  s += arrow("ar" + id, 270, 72, 160, 130) + arrow("ar" + id, 410, 72, 520, 130);
  s += `<text x="190" y="104" font-size="12.5" fill="#3b4a66" font-weight="700" text-anchor="middle">${esc(yes.label)}</text>`;
  s += `<text x="490" y="104" font-size="12.5" fill="#3b4a66" font-weight="700" text-anchor="middle">${esc(no.label)}</text>`;
  s += box(10, 130, 300, 108, yes.tone, yes.lines, { sizes: [13.5, 12] });
  s += box(370, 130, 300, 108, no.tone, no.lines, { sizes: [13.5, 12] });
  return s + `</svg>`;
}

/** வார அட்டவணை/காலக் கட்டம் — மாதம் வாரியான பயிற்சித் திட்டம் */
export function planDiagram(cols, label) {
  const W = 680, n = cols.length, g = 10, bw = (W - 20 - g * (n - 1)) / n, H = 220;
  let s = open(W, H, label);
  cols.forEach((c, i) => {
    const x = 10 + i * (bw + g);
    s += `<rect x="${x}" y="8" width="${bw}" height="34" rx="9" fill="${TONE[c.tone][1]}"/><text x="${x + bw / 2}" y="30" font-size="14" fill="#fff" font-weight="800" text-anchor="middle">${esc(c.head)}</text>`;
    s += `<rect x="${x}" y="46" width="${bw}" height="164" rx="9" fill="${TONE[c.tone][0]}" stroke="${TONE[c.tone][1]}" stroke-width="1.4"/>`;
    c.lines.forEach((t, j) => { s += `<text x="${x + 10}" y="${70 + j * 24}" font-size="12" fill="${TONE[c.tone][2]}" font-weight="${j === 0 ? 800 : 500}">${esc(t)}</text>`; });
  });
  return s + `</svg>`;
}

/** மனத்தைக் குறிக்கும் உறுப்புகள் — மையத்தில் ஆன்மா (சூரியன்), வெளியே லக்னம். rings = [{name, role, value, tone}] உள்ளிருந்து வெளி. */
export function mindRings(rings, label) {
  const W = 680, H = 360, cx = 180, cy = 180, R0 = 42, step = 28, n = rings.length;
  let s = open(W, H, label);
  const rs = rings.map((_, i) => R0 + i * step);
  for (let i = n - 1; i >= 0; i--) {
    const [bg, st] = TONE[rings[i].tone];
    s += `<circle cx="${cx}" cy="${cy}" r="${rs[i]}" fill="${bg}" stroke="${st}" stroke-width="1.6"/>`;
  }
  rings.forEach((r, i) => {
    const y = i === 0 ? cy + 5 : cy - (rs[i] - step / 2) + 5;
    s += `<text x="${cx}" y="${y}" font-size="12.5" fill="${TONE[r.tone][2]}" font-weight="800" text-anchor="middle">${esc(r.name)}</text>`;
  });
  const ch = 62, g = (H - 16 - n * ch) / Math.max(1, n - 1);
  rings.slice().reverse().forEach((r, k) => {
    const y = 8 + k * (ch + g), [bg, st, ink] = TONE[r.tone];
    s += `<rect x="380" y="${y}" width="290" height="${ch}" rx="10" fill="${bg}" stroke="${st}" stroke-width="1.4"/>`;
    s += `<text x="392" y="${y + 20}" font-size="13" fill="${ink}" font-weight="800">${esc(r.name)} — ${esc(r.role)}</text>`;
    s += boxLines(392, y, r.value, 12, 270);
  });
  return s + `</svg>`;
}
function boxLines(x, cardY, text, fs, w) {
  const cap = Math.max(6, Math.floor(w / (fs * 0.62)));
  const lines = wrap(text, cap).slice(0, 2), y0 = cardY + (lines.length > 1 ? 38 : 44);
  return lines.map((ln, i) => `<text x="${x}" y="${y0 + i * 15}" font-size="${fs}" fill="#3b4a66">${esc(ln)}</text>`).join("");
}
