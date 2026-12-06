// ஜோதிடம் கற்போம் — பாடங்களுக்கான வரைபடங்கள் (நிலையான SVG உரை; build நேரத்தில் உருவாகும்).
// எல்லாம் தூய function-கள்: உள்ளீடு → SVG string. உலாவியில் JS தேவையில்லை.
// ⚠ பயனருக்குத் தெரியும் உரை தமிழில் மட்டும் (scripts/test-learn.mjs சோதிக்கும்).

export const RASHIS = ["மேஷம்","ரிஷபம்","மிதுனம்","கடகம்","சிம்மம்","கன்னி","துலாம்","விருச்சிகம்","தனுசு","மகரம்","கும்பம்","மீனம்"];
export const NAKS = [
  "அசுவினி","பரணி","கார்த்திகை","ரோகிணி","மிருகசீரிடம்","திருவாதிரை","புனர்பூசம்","பூசம்","ஆயில்யம்",
  "மகம்","பூரம்","உத்திரம்","அஸ்தம்","சித்திரை","சுவாதி","விசாகம்","அனுஷம்","கேட்டை",
  "மூலம்","பூராடம்","உத்திராடம்","திருவோணம்","அவிட்டம்","சதயம்","பூரட்டாதி","உத்திரட்டாதி","ரேவதி",
];
export const PLANETS = ["சூரியன்","சந்திரன்","செவ்வாய்","புதன்","குரு","சுக்கிரன்","சனி","ராகு","கேது"];
export const P_COLOR = {
  "சூரியன்": "#e8641a", "சந்திரன்": "#6f86a8", "செவ்வாய்": "#c0392b", "புதன்": "#2e7d5b", "குரு": "#c99a06",
  "சுக்கிரன்": "#b0407a", "சனி": "#3b4a66", "ராகு": "#5b4b8a", "கேது": "#8a5a3b",
};
// நான்கு தத்துவ நிறங்கள் (நெருப்பு · நிலம் · காற்று · நீர்)
export const EL_COLOR = ["#fde3d3", "#e6f0dc", "#e3ecf8", "#dff1f1"];
export const EL_INK = ["#b2471a", "#4c7a2a", "#3a5f9a", "#1f7a7a"];

const FONT = "'Noto Sans Tamil','Latha',sans-serif";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const svgOpen = (w, h, label) =>
  `<svg class="dg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || "")}" font-family="${FONT}">`;

// ── தென்னிந்தியக் கட்டம் ─────────────────────────────────────────────
// ராசிகள் எப்போதும் ஒரே இடத்தில்: மேல் வரிசை மீனம்·மேஷம்·ரிஷபம்·மிதுனம் (கடிகாரச் சுற்றில்).
export const SI_POS = { 11: [0, 0], 0: [0, 1], 1: [0, 2], 2: [0, 3], 10: [1, 0], 3: [1, 3], 9: [2, 0], 4: [2, 3], 8: [3, 0], 7: [3, 1], 6: [3, 2], 5: [3, 3] };

/**
 * southChart({ names, cells, lagna, fill, houseNums, center, tags, label, small })
 *  names: true → ஒவ்வொரு கட்டத்திலும் ராசிப் பெயர் (மேல் இடம்)
 *  cells: { ராசி எண்: ["வரி", …] } → நடுவில் (கிரகங்கள்)
 *  cellColors: { ராசி எண்: ["நிறம்", …] } → cells வரிகளின் நிறம்
 *  lagna: ராசி எண் → மூலையில் சாய்கோடு + "லக்னம்"
 *  fill: { ராசி எண்: "#நிறம்" }
 *  houseNums: true → லக்னத்திலிருந்து வீட்டு எண் (வட்டத்தில், மேல் வலம்)
 *  center: ["தலைப்பு", "துணை"] ; tags: { ராசி எண்: "சிறு குறி" } (கீழே)
 */
export function southChart(o = {}) {
  const W = 112, H = 86, PAD = 4;
  const w = W * 4 + PAD * 2, h = H * 4 + PAD * 2;
  let s = svgOpen(w, h, o.label || "தென்னிந்திய ஜாதகக் கட்டம்");
  s += `<rect x="${PAD}" y="${PAD}" width="${W * 4}" height="${H * 4}" fill="#fff" stroke="#c44f0e" stroke-width="2.5" rx="4"/>`;
  for (let r = 0; r < 12; r++) {
    const [row, col] = SI_POS[r];
    const x = PAD + col * W, y = PAD + row * H;
    const fill = o.fill?.[r] || "#fffdfa";
    s += `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${fill}" stroke="#e3a77c" stroke-width="1.2"/>`;
    if (o.names !== false) s += `<text x="${x + 6}" y="${y + 15}" font-size="11.5" fill="#8a5a3b" font-weight="600">${esc(RASHIS[r])}</text>`;
    if (o.lagna === r) {
      s += `<line x1="${x}" y1="${y + H - 24}" x2="${x + 24}" y2="${y + H}" stroke="#c0392b" stroke-width="2"/>`; // கீழ் இடது மூலை — ராசிப் பெயரைத் தொடாது
      s += `<text x="${x + W - 6}" y="${y + H - 7}" font-size="11" fill="#c0392b" font-weight="800" text-anchor="end">லக்னம்</text>`;
    }
    if (o.houseNums && typeof o.lagna === "number") {
      const hn = ((r - o.lagna + 12) % 12) + 1;
      s += `<circle cx="${x + W - 14}" cy="${y + 14}" r="10" fill="#1e2a3b"/><text x="${x + W - 14}" y="${y + 18.5}" font-size="11.5" fill="#fff" text-anchor="middle" font-weight="700">${hn}</text>`;
    }
    const lines = o.cells?.[r] || [];
    const lh = lines.length > 3 ? 13 : 16;
    const y0 = y + H / 2 + 6 - ((lines.length - 1) * lh) / 2;
    lines.forEach((t, i) => {
      const col2 = o.cellColors?.[r]?.[i] || P_COLOR[t] || "#1e2a3b";
      s += `<text x="${x + W / 2}" y="${y0 + i * lh}" font-size="${lines.length > 3 ? 11.5 : 13}" fill="${col2}" font-weight="700" text-anchor="middle">${esc(t)}</text>`;
    });
    if (o.tags?.[r]) s += `<text x="${x + W / 2}" y="${y + H - 7}" font-size="10.5" fill="#c44f0e" font-weight="700" text-anchor="middle">${esc(o.tags[r])}</text>`;
  }
  // நடுப் பகுதி
  s += `<rect x="${PAD + W}" y="${PAD + H}" width="${W * 2}" height="${H * 2}" fill="#fff4ea" stroke="#e3a77c" stroke-width="1.2"/>`;
  const c = o.center || [];
  c.forEach((t, i) => {
    s += `<text x="${PAD + W * 2}" y="${PAD + H * 2 + 6 + (i - (c.length - 1) / 2) * 22}" font-size="${i === 0 ? 17 : 12.5}" fill="${i === 0 ? "#c44f0e" : "#3b4a66"}" font-weight="${i === 0 ? 800 : 500}" text-anchor="middle">${esc(t)}</text>`;
  });
  return s + `</svg>`;
}

// ── வட இந்தியக் கட்டம் (வீடுகள் நிலையானவை, ராசி எண்கள் மாறும்) ────────────
const NI_CENTER = [[200, 112], [100, 48], [48, 100], [112, 200], [48, 300], [100, 352], [200, 288], [300, 352], [352, 300], [288, 200], [352, 100], [300, 48]];
export function northChart(o = {}) {
  const S = 400, P = 6;
  let s = svgOpen(S + P * 2, S + P * 2, o.label || "வட இந்திய ஜாதகக் கட்டம்");
  s += `<g transform="translate(${P},${P})"><rect width="${S}" height="${S}" fill="#fffdfa" stroke="#c44f0e" stroke-width="2.5"/>`;
  s += `<line x1="0" y1="0" x2="${S}" y2="${S}" stroke="#e3a77c" stroke-width="1.4"/><line x1="${S}" y1="0" x2="0" y2="${S}" stroke="#e3a77c" stroke-width="1.4"/>`;
  s += `<polygon points="${S / 2},0 ${S},${S / 2} ${S / 2},${S} 0,${S / 2}" fill="none" stroke="#e3a77c" stroke-width="1.4"/>`;
  const lag = o.lagna ?? 0;
  for (let hIdx = 0; hIdx < 12; hIdx++) {
    const [cx, cy] = NI_CENTER[hIdx];
    const rashiNo = ((lag + hIdx) % 12) + 1;
    if (o.fill?.[hIdx + 1]) s += `<circle cx="${cx}" cy="${cy}" r="30" fill="${o.fill[hIdx + 1]}"/>`;
    s += `<text x="${cx}" y="${cy - 8}" font-size="15" fill="#c44f0e" font-weight="800" text-anchor="middle">${rashiNo}</text>`;
    if (o.houseLabels) s += `<text x="${cx}" y="${cy + 10}" font-size="10.5" fill="#6b7a94" text-anchor="middle">${hIdx + 1}ஆம் வீடு</text>`;
    (o.cells?.[hIdx + 1] || []).forEach((t, i) => {
      s += `<text x="${cx}" y="${cy + 26 + i * 14}" font-size="12" fill="${P_COLOR[t] || "#1e2a3b"}" font-weight="700" text-anchor="middle">${esc(t)}</text>`;
    });
  }
  return s + `</g></svg>`;
}

// ── ராசி வளையம் (வானச் சக்கரம்) ──────────────────────────────────────
// 0° மேஷம் இடப்பக்கம் (கிழக்கு), எதிர்க் கடிகாரச் சுற்றில் — வானியல் மரபு.
const polar = (cx, cy, r, deg) => { const a = Math.PI - (deg * Math.PI) / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
const arc = (cx, cy, r1, r2, d1, d2) => {
  const [x1, y1] = polar(cx, cy, r2, d1), [x2, y2] = polar(cx, cy, r2, d2), [x3, y3] = polar(cx, cy, r1, d2), [x4, y4] = polar(cx, cy, r1, d1);
  const large = d2 - d1 > 180 ? 1 : 0;
  return `M${x1},${y1} A${r2},${r2} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${r1},${r1} 0 ${large} 0 ${x4},${y4} Z`;
};
/**
 * zodiacWheel({ naks, fill, markers, center, earth, label, degrees })
 *  naks: true → உள் வளையத்தில் 27 நட்சத்திரம்
 *  fill: { ராசி எண்: நிறம் } (இல்லையேல் தத்துவ நிறம்)
 *  markers: [{deg, text, color}] → வளையத்தின் உள்ளே புள்ளி + பெயர்
 *  earth: true → நடுவில் "பூமி"
 */
export function zodiacWheel(o = {}) {
  const S = 520, cx = S / 2, cy = S / 2;
  const R2 = 250, R1 = o.naks ? 200 : 170, N1 = 140;
  let s = svgOpen(S, S, o.label || "ராசி மண்டலச் சக்கரம்");
  for (let r = 0; r < 12; r++) {
    const fill = o.fill?.[r] || EL_COLOR[r % 4];
    s += `<path d="${arc(cx, cy, R1, R2, r * 30, r * 30 + 30)}" fill="${fill}" stroke="#c44f0e" stroke-width="1.2"/>`;
    const [tx, ty] = polar(cx, cy, (R1 + R2) / 2, r * 30 + 15);
    s += `<text x="${tx}" y="${ty - 2}" font-size="14" font-weight="700" fill="${EL_INK[r % 4]}" text-anchor="middle">${esc(RASHIS[r])}</text>`;
    s += `<text x="${tx}" y="${ty + 15}" font-size="10.5" fill="#6b7a94" text-anchor="middle">${r * 30}°–${r * 30 + 30}°</text>`;
  }
  if (o.naks) {
    for (let n = 0; n < 27; n++) {
      const d1 = n * (40 / 3), d2 = d1 + 40 / 3;
      s += `<path d="${arc(cx, cy, N1, R1, d1, d2)}" fill="${n % 2 ? "#fffaf4" : "#fff1e4"}" stroke="#e3a77c" stroke-width="0.8"/>`;
      const mid = d1 + 20 / 3;
      const [tx, ty] = polar(cx, cy, (N1 + R1) / 2, mid);
      let rot = -(180 - mid); // ஆரத்தின் திசையில்
      if (mid < 90 || mid > 270) rot += 180; // எழுத்து தலைகீழாக வராமல்
      s += `<text x="${tx}" y="${ty + 3.5}" font-size="9.2" fill="#3b4a66" text-anchor="middle" transform="rotate(${rot} ${tx} ${ty})">${esc(NAKS[n])}</text>`;
    }
  }
  const inner = o.naks ? N1 : R1;
  s += `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="#fff" stroke="#e3a77c"/>`;
  if (o.earth) {
    s += `<circle cx="${cx}" cy="${cy}" r="26" fill="#3a7bd5"/><path d="M${cx - 14},${cy - 8} q8,-6 14,2 q6,8 12,0" fill="none" stroke="#7bc96f" stroke-width="5" stroke-linecap="round"/>`;
    s += `<text x="${cx}" y="${cy + 46}" font-size="13" fill="#1e2a3b" font-weight="700" text-anchor="middle">பூமி</text>`;
  }
  (o.markers || []).forEach((m) => {
    const [mx, my] = polar(cx, cy, inner - 22, m.deg);
    s += `<circle cx="${mx}" cy="${my}" r="9" fill="${m.color || P_COLOR[m.text] || "#e8641a"}" stroke="#fff" stroke-width="2"/>`;
    const [lx, ly] = polar(cx, cy, inner - 48, m.deg);
    s += `<text x="${lx}" y="${ly + 4}" font-size="12" font-weight="700" fill="${m.color || P_COLOR[m.text] || "#1e2a3b"}" text-anchor="middle">${esc(m.text)}</text>`;
  });
  (o.center || []).forEach((t, i) => {
    s += `<text x="${cx}" y="${cy + (o.earth ? 70 : 0) + i * 18}" font-size="${i ? 11.5 : 13}" fill="#3b4a66" text-anchor="middle" font-weight="${i ? 400 : 700}">${esc(t)}</text>`;
  });
  // கிழக்கு/திசைக் குறி
  s += `<text x="12" y="${cy - 8}" font-size="11" fill="#c44f0e" font-weight="700">0° தொடக்கம்</text>`;
  return s + `</svg>`;
}

// ── ஒரு ராசியில் நட்சத்திரப் பாதங்கள் (30° = 9 பாதம்) ───────────────────
export function padaBar(rashiIdx, o = {}) {
  const W = 640, H = 120, x0 = 20, bw = W - 40;
  let s = svgOpen(W, H, o.label || `${RASHIS[rashiIdx]} ராசியின் நட்சத்திரப் பாதங்கள்`);
  s += `<text x="${W / 2}" y="18" font-size="14" font-weight="800" fill="#c44f0e" text-anchor="middle">${esc(RASHIS[rashiIdx])} (${rashiIdx * 30}° – ${rashiIdx * 30 + 30}°) = 9 பாதங்கள்</text>`;
  const start = rashiIdx * 9; // பாத எண் (0..107)
  const cw = bw / 9;
  let prevNak = -1, nakStartX = x0;
  for (let i = 0; i < 9; i++) {
    const g = start + i, nak = Math.floor(g / 4), pada = (g % 4) + 1;
    const x = x0 + i * cw;
    const fill = nak % 2 ? "#fff1e4" : "#e8f1fb";
    s += `<rect x="${x}" y="30" width="${cw}" height="34" fill="${fill}" stroke="#e3a77c"/>`;
    s += `<text x="${x + cw / 2}" y="52" font-size="12.5" fill="#1e2a3b" text-anchor="middle" font-weight="700">${pada}</text>`;
    if (nak !== prevNak) {
      if (prevNak >= 0) s += nakLabel(prevNak, nakStartX, x);
      prevNak = nak; nakStartX = x;
    }
  }
  s += nakLabel(prevNak, nakStartX, x0 + bw);
  for (let i = 0; i <= 9; i += 3) s += `<text x="${x0 + i * cw}" y="112" font-size="10.5" fill="#6b7a94" text-anchor="middle">${(i * 10) / 3 === 0 ? 0 : fmtDeg((i * 10) / 3)}</text>`;
  return s + `</svg>`;
  function nakLabel(n, a, b) {
    return `<line x1="${a + 2}" y1="70" x2="${b - 2}" y2="70" stroke="#c44f0e" stroke-width="2"/><text x="${(a + b) / 2}" y="88" font-size="12" fill="#c44f0e" text-anchor="middle" font-weight="700">${esc(NAKS[n])}</text>`;
  }
}
const fmtDeg = (d) => { const D = Math.floor(d + 1e-9), M = Math.round((d - D) * 60); return M ? `${D}°${M}′` : `${D}°`; };

// ── கிடைமட்டக் காலப் பட்டை (தசை வரிசை போன்றவை) ────────────────────────
// items: [{text, value, color, sub}]
export function timeline(items, o = {}) {
  const W = 680, x0 = 10, bw = W - 20, total = items.reduce((a, b) => a + b.value, 0);
  const H = 116;
  let s = svgOpen(W, H, o.label || "காலப் பட்டை");
  let x = x0;
  items.forEach((it, i) => {
    const w = (it.value / total) * bw;
    s += `<rect x="${x}" y="14" width="${w}" height="40" fill="${it.color || P_COLOR[it.text] || "#e8641a"}" stroke="#fff" stroke-width="2" rx="4"/>`;
    const up = i % 2 === 0;
    if (w > 46) s += `<text x="${x + w / 2}" y="39" font-size="12" fill="#fff" font-weight="700" text-anchor="middle">${esc(it.short || it.value)}</text>`;
    s += `<text x="${x + w / 2}" y="${up ? 74 : 94}" font-size="11.5" fill="#1e2a3b" font-weight="700" text-anchor="middle">${esc(it.text)}</text>`;
    if (it.sub) s += `<text x="${x + w / 2}" y="${up ? 88 : 108}" font-size="10" fill="#6b7a94" text-anchor="middle">${esc(it.sub)}</text>`;
    x += w;
  });
  return s + `</svg>`;
}

// ── சூரிய குடும்பம் — பூமியிலிருந்து பார்க்கும் பார்வை ──────────────────
export function orbitDiagram() {
  const W = 640, H = 330, cx = 230, cy = 165;
  let s = svgOpen(W, H, "சூரியனைச் சுற்றும் கிரகங்கள் — பூமியிலிருந்து பார்த்தால் ராசி வளையத்தின் பின்னணியில் தெரிகின்றன");
  s += `<rect width="${W}" height="${H}" fill="#14213d" rx="10"/>`;
  for (let i = 0; i < 60; i++) { const x = (i * 97) % W, y = (i * 53) % H; s += `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.8 : 1.4}" fill="#fff" opacity=".6"/>`; }
  const orb = [[38, "புதன்", "#7bc96f"], [62, "சுக்கிரன்", "#f3a6c8"], [90, "பூமி", "#5fa8ff"], [118, "செவ்வாய்", "#ff7a5c"], [150, "குரு", "#ffd36b"]];
  s += `<circle cx="${cx}" cy="${cy}" r="18" fill="#ffb347"/><text x="${cx}" y="${cy + 36}" font-size="12" fill="#ffd9a8" text-anchor="middle" font-weight="700">சூரியன்</text>`;
  orb.forEach(([r, name, col], i) => {
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".25"/>`;
    const a = [0.6, 3.5, 4.1, 5.4, 1.2][i];
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    s += `<circle cx="${x}" cy="${y}" r="${name === "பூமி" ? 7 : 5.5}" fill="${col}"/><text x="${x + 9}" y="${y - 6}" font-size="11.5" fill="${col}" font-weight="700">${name}</text>`;
    if (name === "பூமி") s += `<circle cx="${x + 13}" cy="${y + 4}" r="3" fill="#ddd"/><text x="${x + 18}" y="${y + 18}" font-size="10.5" fill="#ddd">சந்திரன்</text>`;
  });
  // ராசி வளையம் (வலப்புறப் பட்டை)
  s += `<rect x="440" y="20" width="180" height="290" rx="12" fill="#ffffff" fill-opacity=".08" stroke="#ffd36b" stroke-opacity=".5"/>`;
  ["தொலைவில் உள்ள", "நட்சத்திரக் கூட்டங்கள்", "= ராசி மண்டலம்", "", "கிரகங்கள் இந்தப்", "பின்னணியில் நகர்வதைப்", "பார்க்கிறோம்"].forEach((t, i) =>
    s += `<text x="530" y="${70 + i * 26}" font-size="13" fill="${i < 3 ? "#ffd36b" : "#e6ecf5"}" text-anchor="middle" font-weight="${i < 3 ? 700 : 400}">${t}</text>`);
  return s + `</svg>`;
}

// ── எளிய அட்டவணை ─────────────────────────────────────────────────────
export function table(head, rows, o = {}) {
  const th = head.map((h) => `<th>${h}</th>`).join("");
  const tr = rows.map((r) => `<tr>${r.map((c, i) => (i === 0 && o.firstBold !== false ? `<td class="b">${c}</td>` : `<td>${c}</td>`)).join("")}</tr>`).join("");
  return `<div class="tbl-wrap"><table class="tbl${o.cls ? " " + o.cls : ""}"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

// ── உரைத் துணைகள் ─────────────────────────────────────────────────────
export const fig = (svg, cap) => `<figure class="fig">${svg}${cap ? `<figcaption>${cap}</figcaption>` : ""}</figure>`;
export const note = (html, kind = "tip", title) => {
  const t = title || { tip: "குறிப்பு", key: "நினைவில் கொள்ளுங்கள்", ex: "உதாரணம்", warn: "கவனம்" }[kind];
  return `<aside class="note ${kind}"><b class="note-t">${t}</b>${html}</aside>`;
};
export const ul = (items) => `<ul class="ul">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
export const ol = (items) => `<ol class="ol">${items.map((i) => `<li>${i}</li>`).join("")}</ol>`;
export const chip = (t, color) => `<span class="chip" style="--c:${color || P_COLOR[t] || "#e8641a"}">${t}</span>`;
export const cards = (items) => `<div class="cards">${items.map((c) => `<div class="card" style="--c:${c.color || "#e8641a"}"><div class="card-h">${c.title}</div>${c.body}</div>`).join("")}</div>`;

// ── எல்லாப் பாடங்களும் பகிரும் ஒரே உதாரண ஜாதகம் (வானியலில் சாத்தியமான அமைப்பு) ─────────
// லக்னம் சிம்மம். சந்திரன் தனுசு 18° (பூராடம் 2ஆம் பாதம் → சுக்கிர தசையில் பிறப்பு).
// சூரியன்–புதன் 25°, சூரியன்–சுக்கிரன் 15° (புதன் ≤28°, சுக்கிரன் ≤47° — சரி); ராகு–கேது 180°.
export const RASHI_LORD = ["செவ்வாய்","சுக்கிரன்","புதன்","சந்திரன்","சூரியன்","புதன்","சுக்கிரன்","செவ்வாய்","குரு","சனி","சனி","குரு"];
export const EXAMPLE = {
  lagna: 4, lagnaDeg: 14,
  planets: [
    { p: "சூரியன்", r: 0, d: 20 },   // மேஷம் — உச்சம், 9ஆம் வீடு
    { p: "சந்திரன்", r: 8, d: 18 },  // தனுசு — 5ஆம் வீடு, பூராடம் 2
    { p: "செவ்வாய்", r: 9, d: 10 },  // மகரம் — உச்சம், 6ஆம் வீடு
    { p: "புதன்", r: 11, d: 25 },    // மீனம் — நீசம், 8ஆம் வீடு
    { p: "குரு", r: 2, d: 14 },      // மிதுனம் — 11ஆம் வீடு (சந்திரனுக்கு 7 → கஜகேசரி)
    { p: "சுக்கிரன்", r: 1, d: 5 },  // ரிஷபம் — ஆட்சி, 10ஆம் வீடு
    { p: "சனி", r: 6, d: 22 },       // துலாம் — உச்சம், 3ஆம் வீடு
    { p: "ராகு", r: 10, d: 3 },      // கும்பம் — 7ஆம் வீடு
    { p: "கேது", r: 4, d: 3 },       // சிம்மம் — லக்னம்
  ],
};
/** உதாரண ஜாதகத்தின் southChart cells: { ராசி: [கிரகப் பெயர்கள்] } (withDeg → "சூரியன் 20°") */
export function exampleCells(withDeg = false) {
  const c = {};
  for (const x of EXAMPLE.planets) (c[x.r] ||= []).push(withDeg ? `${x.p} ${x.d}°` : x.p);
  return c;
}
