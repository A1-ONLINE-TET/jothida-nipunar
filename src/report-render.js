// ═══════════════════════════════════════════════════════════════════════════
// PDF அறிக்கை வரைதல் — client (App.jsx) + node script இரண்டும் பயன்படுத்தும் தூய module.
// chartSVGString (தென்னிந்தியக் கட்டம் SVG), PDF_BASE_CSS, renderDocHtml(doc) —
// `worker/src/report-doc.js` தரும் ஆவணத்தை ({chapters[].sections[].blocks[]}) HTML-ஆக வரையும்.
// தமிழ் மட்டும்; emoji இல்லை; காவித் தோற்றம் (CLAUDE.md "PDF 2026-12-01").
// ═══════════════════════════════════════════════════════════════════════════
import { RASHIS, NAKSHATRAS } from "./engine.js";

export const P_SHORT = {"சூரியன்":"சூ","சந்திரன்":"சந்","செவ்வாய்":"செவ்","புதன்":"புத","குரு":"கு","சுக்கிரன்":"சுக்","சனி":"சனி","ராகு":"ராகு","கேது":"கேது"};
export const pShortTa = (ta) => P_SHORT[ta] || String(ta || "").slice(0, 3);
export const NAK_SHORT = [
  "அசு","பர","கார்","ரோ","மிரு",
  "திரு","புன","பூச","ஆயி","மக",
  "பூர","உத்","அஸ்","சித்","சுவா",
  "விசா","அனு","கேட்","மூல","பூரா",
  "உத்தி","ஓண","அவி","சத",
  "பூரட்","உத்ரட்","ரேவ"
];
export function nakPadaLabelTa(p) {
  const i = (p.nakIdx >= 0 && p.nakIdx < 27) ? p.nakIdx : NAKSHATRAS.indexOf(p.nakshatraTa);
  if (i < 0 || !p.nakshatraTa) return "";
  return `${NAK_SHORT[i]}${p.pada ? "-" + p.pada : ""}`;
}

export function chartSVGString(planetList, lagnaIdx, chartTitle, isNavamsa=false, labels={}) {
  const pShort = labels.pShort || pShortTa, nakPadaLabel = labels.nakPadaLabel || nakPadaLabelTa;
  const cW=80,cH=68,W=cW*4,H=cH*4;
  const siPos=[{r:11,row:0,col:0},{r:0,row:0,col:1},{r:1,row:0,col:2},{r:2,row:0,col:3},{r:10,row:1,col:0},{r:3,row:1,col:3},{r:9,row:2,col:0},{r:4,row:2,col:3},{r:8,row:3,col:0},{r:7,row:3,col:1},{r:6,row:3,col:2},{r:5,row:3,col:3}];
  const rp={};
  planetList.forEach(p=>{
    const ri=isNavamsa?(p.navRashiIdx??RASHIS.indexOf(p.navRashi)):RASHIS.indexOf(p.rashi);
    if(ri>=0){if(!rp[ri])rp[ri]=[];rp[ri].push(p);}
  });
  const mR=isNavamsa?(planetList[1]?.navRashiIdx??0):planetList.findIndex(p=>p.ta==="சந்திரன்")>=0?RASHIS.indexOf(planetList.find(p=>p.ta==="சந்திரன்")?.rashi||RASHIS[0]):0;

  let cells="";
  siPos.forEach(({r:rashi,row,col})=>{
    const x=col*cW,y=row*cH,isL=rashi===lagnaIdx;
    const planets=rp[rashi]||[];
    // Center-aligned planet names; shrink rows on stellium
    const rowH=planets.length>4?Math.max(10,(cH-6)/planets.length):14;
    const totalH=planets.length*rowH;
    const startY=y+(cH-totalH)/2;
    planets.forEach((p,pi)=>{
      const shortN=pShort(p.ta);
      const nak=!isNavamsa?nakPadaLabel(p):"";
      const nakT=nak?`<tspan dx="2" font-size="6.5" font-weight="400" fill="#555">${nak}</tspan>`:"";
      cells+=`<text x="${x+cW/2}" y="${startY+pi*rowH+10}" text-anchor="middle" fill="#000" font-size="10" font-weight="600" font-family="'Noto Sans Tamil',sans-serif">${shortN}${nakT}</text>`;
    });
    if(isL) cells+=`<text x="${x+cW/2}" y="${y+cH-4}" text-anchor="middle" fill="#cc0000" font-size="10" font-weight="900" font-family="sans-serif">லக்</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${W+4} ${H+4}" width="${W+4}" height="${H+4}" style="background:#fff">
    <rect x="-1" y="-1" width="${W+2}" height="${H+2}" fill="none" stroke="#1a8d1a" stroke-width="3"/>
    <rect x="2" y="2" width="${W-4}" height="${H-4}" fill="none" stroke="#1a8d1a" stroke-width="1"/>
    ${[1,2,3].map(i=>`<line x1="${cW*i}" y1="0" x2="${cW*i}" y2="${H}" stroke="#1a8d1a" stroke-width="1.5"/><line x1="0" y1="${cH*i}" x2="${W}" y2="${cH*i}" stroke="#1a8d1a" stroke-width="1.5"/>`).join("")}
    <rect x="${cW}" y="${cH}" width="${cW*2}" height="${cH*2}" fill="#fff" stroke="#1a8d1a" stroke-width="1.5"/>
    <text x="${W/2}" y="${H/2-8}" text-anchor="middle" fill="#000" font-size="12" font-weight="700" font-family="'Noto Sans Tamil',sans-serif">${chartTitle}</text>
    <text x="${W/2}" y="${H/2+10}" text-anchor="middle" fill="#000" font-size="14" font-weight="900" font-family="'Noto Sans Tamil',serif">${RASHIS[mR>=0?mR:0]}</text>
    ${cells}
  </svg>`;
}

export const PDF_BASE_CSS = `*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Noto Sans Tamil',sans-serif;background:#f5f6f8;color:#1e2a3b;padding:18px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{max-width:760px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06)}
.hdr{background:linear-gradient(135deg,#f58a45,#e8641a 55%,#c44f0e);text-align:center;padding:20px 20px 16px;color:#ffffff}
.hdr img{width:200px;height:auto;object-fit:contain;border-radius:12px;background:#ffffff;padding:6px 10px;margin-bottom:8px}
.hdr h1{font-size:20px;font-family:'Noto Serif Tamil',serif;letter-spacing:0.5px}
.hdr .nm{font-size:17px;font-weight:700;margin-top:4px}
.hdr .sub{font-size:11px;opacity:0.9;margin-top:4px}
.body{padding:18px 22px}
.sec{margin-bottom:22px;page-break-inside:avoid;border:1px solid #e3e8f2;border-radius:12px;overflow:hidden;background:#ffffff}
.sec-hd{display:flex;align-items:center;gap:8px;background:#fff2e8;color:#1e2a3b;border-left:4px solid #e8641a;font-family:'Noto Serif Tamil',serif;font-size:13.5px;font-weight:700;padding:8px 12px}
.sec-in{padding:10px 12px}
.info-tbl{width:100%;border-collapse:collapse;font-size:11.5px}
.info-tbl td{padding:5px 8px;border-bottom:1px solid #eef1f6}.info-tbl td:first-child{color:#55626f;font-weight:600;width:38%}
table.pt{width:100%;border-collapse:collapse;font-size:10px;border:1px solid #e3e8f2;background:#ffffff}
table.pt th{background:#fff2e8;color:#1e2a3b;padding:5px 6px;text-align:left;font-size:9.5px;border-bottom:1px solid #ffd6bc}
table.pt td{padding:4px 6px;border-bottom:1px solid #eef1f6}
table.pt tr.alt td{background:#f5f7fb}
.mono{font-variant-numeric:tabular-nums}
.olabox{background:#f5f7fb;border:1px solid #e3e8f2;border-left:3px solid #e8641a;border-radius:8px;padding:6px 10px;margin-bottom:6px;font-size:10.5px;page-break-inside:avoid}
.olainote{background:#fff2e8;border:1px solid #ffd6bc;border-radius:8px;padding:5px 10px;margin:6px 0;font-size:9.5px;color:#4a5365}
.charts{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.charts>div{flex:1;min-width:280px;max-width:340px;background:#ffffff;border:1px solid #e3e8f2;border-radius:8px;padding:6px}
.ftr{background:#f5f7fb;color:#55626f;text-align:center;padding:12px;font-size:9.5px;line-height:1.8;border-top:1px solid #e3e8f2}
@media print{body{padding:0;background:#fff}.page{box-shadow:none;max-width:100%}.no-print{display:none!important}.sec{page-break-inside:avoid}}
.btn{position:fixed;bottom:20px;right:20px;background:linear-gradient(135deg,#f58a45,#e8641a);color:#ffffff;border:none;border-radius:10px;padding:12px 24px;font-size:14px;font-weight:700;cursor:pointer;font-family:'Noto Sans Tamil',sans-serif;box-shadow:0 6px 16px rgba(232,100,26,0.28)}`;
// ஆவண அறிக்கைக்கான கூடுதல் பாணி — அதிகாரம் (புதிய பக்கம்), பொருளடக்கம், பத்தி, பெட்டி
export const PDF_DOC_CSS = `
.toc{columns:2;column-gap:18px;font-size:11px;line-height:1.9}.toc div{break-inside:avoid}
.ch{page-break-before:always;margin-top:6px}.ch:first-of-type{page-break-before:auto}
.ch-hd{background:linear-gradient(135deg,#f58a45,#e8641a 55%,#c44f0e);color:#fff;border-radius:12px;padding:12px 16px;margin:10px 0 14px;font-family:'Noto Serif Tamil',serif;font-size:16px;font-weight:700}
.ch-hd small{display:block;font-family:'Noto Sans Tamil',sans-serif;font-size:10px;font-weight:400;opacity:.9;margin-top:2px}
.lead{background:#fff2e8;border:1px solid #ffd6bc;border-radius:10px;padding:8px 12px;font-size:11px;line-height:1.9;margin-bottom:12px}
.doc-p{font-size:11px;line-height:1.95;margin:0 0 7px;text-align:justify}
.doc-ul{margin:4px 0 8px}.doc-ul .olabox{line-height:1.8}
.box{border-radius:10px;padding:8px 12px;margin-bottom:8px;border:1px solid #e3e8f2;border-left-width:4px;font-size:10.5px;line-height:1.85;page-break-inside:avoid}
.box b{display:block;font-size:11.5px;margin-bottom:2px}
.box.good{background:#eaf5ef;border-color:#cfe6da;border-left-color:#2e7d5b}.box.care{background:#fbeeed;border-color:#f0d6d3;border-left-color:#c0564f}
.box.neutral{background:#f8f3e6;border-color:#e9dcc0;border-left-color:#7d6a3f}.box.info{background:#f5f7fb;border-color:#e3e8f2;border-left-color:#e8641a}
.blk-t{font-size:11.5px;font-weight:700;color:#1e2a3b;margin:8px 0 4px}
.cover{text-align:center;padding:30px 20px 10px}.cover .big{font-family:'Noto Serif Tamil',serif;font-size:26px;font-weight:700;color:#1e2a3b;margin:10px 0 4px}
.cover .meta{display:inline-block;text-align:left;background:#fff2e8;border:1px solid #ffd6bc;border-radius:12px;padding:10px 18px;margin-top:14px;font-size:12px;line-height:2}
`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/**
 * ஆவணம் → முழு HTML (அச்சுக்கு). opts: { chartSVG(block) → svg string, logoUrl, ayanamsaName, generatedOn, originNote }
 */
export function renderDocHtml(doc, opts = {}) {
  const chartSVG = opts.chartSVG || ((c) => chartSVGString(c.planets, c.lagnaIdx, c.title, c.kind === "navamsa"));
  const block = (b) => {
    const t = b.title ? `<div class="blk-t">${esc(b.title)}</div>` : "";
    if (b.type === "paras") return t + b.items.map((x) => `<p class="doc-p">${esc(x)}</p>`).join("");
    if (b.type === "list") return t + `<div class="doc-ul">${b.items.map((x) => `<div class="olabox">${esc(x)}</div>`).join("")}</div>`;
    if (b.type === "boxes") return t + b.items.map((x) => `<div class="box ${esc(x.tone || "neutral")}">${x.title ? `<b>${esc(x.title)}</b>` : ""}${esc(x.text)}</div>`).join("");
    if (b.type === "table") return t + `<table class="pt"><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r, i) => `<tr${i % 2 ? ' class="alt"' : ""}>${r.map((c, j) => `<td${j === 0 ? ' style="font-weight:600"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    if (b.type === "chart") { try { return `<div class="charts"><div>${chartSVG(b)}</div></div>`; } catch (_) { return ""; } }
    return "";
  };
  const section = (s) => `<div class="sec"><div class="sec-hd"><span>${esc(s.title || "")}</span></div><div class="sec-in">${(s.blocks || []).map(block).join("")}</div></div>`;
  const sectionNoTitle = (s) => `<div style="margin-bottom:14px">${(s.blocks || []).map(block).join("")}</div>`;
  const chapters = (doc.chapters || []).map((ch, i) => `<div class="ch"><div class="ch-hd">${i + 1}. ${esc(ch.title)}<small>${esc(doc.name)} · ${esc(doc.title)}</small></div>${ch.lead ? `<div class="lead">${esc(ch.lead)}</div>` : ""}${(ch.sections || []).map((s) => (s.title ? section(s) : sectionNoTitle(s))).join("")}</div>`).join("");
  const toc = `<div class="sec"><div class="sec-hd"><span>பொருளடக்கம்</span></div><div class="sec-in toc">${(doc.chapters || []).map((ch, i) => `<div>${i + 1}. ${esc(ch.title)}</div>`).join("")}</div></div>`;
  const m = doc.meta || {};
  const cover = `<div class="cover">${opts.logoUrl ? `<img src="${esc(opts.logoUrl)}" alt="" style="width:220px"/>` : ""}<div class="big">${esc(doc.title)}</div><div style="font-size:15px;font-weight:700">${esc(doc.name)}</div>
<div class="meta">பிறந்த நாள்: ${esc(m.dob)} · ${esc(m.time)}${m.pob ? `<br>பிறந்த இடம்: ${esc(m.pob)}` : ""}<br>லக்னம்: ${esc(m.lagna)} · ராசி: ${esc(m.moonRashi)}<br>நட்சத்திரம்: ${esc(m.nakshatra)} ${esc(m.pada)}ஆம் பாதம்</div></div>`;
  return `<!DOCTYPE html><html lang="ta"><head><meta charset="UTF-8"/><title>${esc(doc.name)} — ${esc(doc.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Serif+Tamil:wght@600;700&display=swap" rel="stylesheet"/>
<style>${PDF_BASE_CSS}${PDF_DOC_CSS}</style></head><body><div class="page">
<div class="hdr">${opts.logoUrl ? `<img src="${esc(opts.logoUrl)}" alt=""/>` : ""}<h1>${esc(doc.title)}</h1><div class="nm">${esc(doc.name)}</div><div class="sub">ஜோதிட நிபுணர் · SATHYA ASTRO</div></div>
<div class="body">${cover}${toc}${chapters}</div>
<div class="ftr">ஜோதிட நிபுணர் · SATHYA ASTRO · www.sathyaastro.com<br>${esc(opts.ayanamsaName || "லாஹிரி")} அயனாம்சம் • உருவாக்கம்: ${esc(opts.generatedOn || doc.generated || "")}</div>
</div><button class="btn no-print" onclick="window.print()">PDF சேமி / அச்சிடு</button></body></html>`.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{211E}]/gu, "");
}
