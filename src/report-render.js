// ═══════════════════════════════════════════════════════════════════════════
// PDF அறிக்கை வரைதல் — client (App.jsx) + node script இரண்டும் பயன்படுத்தும் தூய module.
// chartSVGString (தென்னிந்தியக் கட்டம் SVG), PDF_BASE_CSS, renderDocHtml(doc) —
// `worker/src/report-doc.js` தரும் ஆவணத்தை ({chapters[].sections[].blocks[]}) HTML-ஆக வரையும்.
// தமிழ் மட்டும்; emoji இல்லை; காவித் தோற்றம் (CLAUDE.md "PDF 2026-12-01").
// ═══════════════════════════════════════════════════════════════════════════
import { RASHIS, NAKSHATRAS } from "./engine.js";

// ── PDF படங்கள் (2026-12-03 — உரிமையாளர்: "ஒவ்வொரு PDF-க்கும் தேவைப்படும் இடங்களில் படங்கள்; மிகப் பெரியதும் சிறியதும் இல்லாமல்") ──
// public/pdf/<area>.webp (720px, 12 வாழ்க்கைப் பிரிவு + full + yearly; திருமணம் = ஆண் மாலையிட, பெண் நாணித் தலைகுனிந்து — உரிமையாளர் 2026-12-03),
// public/pdf/rasi/<1..12>.webp (240px, 12 ராசிச் சின்னம்), public/pdf/graha/<1..9>.webp (240px, 9 கிரகம்) — Canva Pro AI render, scratchpad `pdfimg.py`.
// அளவுகள்: முகப்பு/ஹீரோ 260–300px · பிரிவு அட்டையில் வலது 150px · ராசி/கிரக சின்னம் 40–56px.
const GRAHA_ORDER = ["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி", "ராகு", "கேது"];
export const PDF_ART_KEYS = ["marriage", "career", "wealth", "health", "education", "children", "family", "property", "business", "foreign", "self", "spirituality", "full", "yearly"];
/** பிரிவு/அறிக்கைப் படம் URL — origin (location.origin / "") + /pdf/<key>.webp; அறியாத key → "" */
export const pdfArtUrl = (key, origin = "") => (PDF_ART_KEYS.includes(key) ? `${origin}/pdf/${key}.webp` : "");
/** ராசிப் பெயர் (தமிழ்) → /pdf/rasi/<n>.webp; அறியாதது → "" */
export const rasiArtUrl = (rashiName, origin = "") => { const i = RASHIS.indexOf(String(rashiName || "").trim()); return i >= 0 ? `${origin}/pdf/rasi/${i + 1}.webp` : ""; };
/** கிரகப் பெயர் (தமிழ்) → /pdf/graha/<n>.webp */
export const grahaArtUrl = (planetTa, origin = "") => { const i = GRAHA_ORDER.indexOf(String(planetTa || "").trim()); return i >= 0 ? `${origin}/pdf/graha/${i + 1}.webp` : ""; };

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
  const LN = labels.stroke || "#1a8d1a", LG = labels.lagnaColor || "#cc0000";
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
    if(isL) cells+=`<text x="${x+cW/2}" y="${y+cH-4}" text-anchor="middle" fill="${LG}" font-size="10" font-weight="900" font-family="sans-serif">லக்</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${W+4} ${H+4}" width="${W+4}" height="${H+4}" style="background:#fff">
    <rect x="-1" y="-1" width="${W+2}" height="${H+2}" fill="none" stroke="${LN}" stroke-width="3"/>
    <rect x="2" y="2" width="${W-4}" height="${H-4}" fill="none" stroke="${LN}" stroke-width="1"/>
    ${[1,2,3].map(i=>`<line x1="${cW*i}" y1="0" x2="${cW*i}" y2="${H}" stroke="${LN}" stroke-width="1.5"/><line x1="0" y1="${cH*i}" x2="${W}" y2="${cH*i}" stroke="${LN}" stroke-width="1.5"/>`).join("")}
    <rect x="${cW}" y="${cH}" width="${cW*2}" height="${cH*2}" fill="#fff" stroke="${LN}" stroke-width="1.5"/>
    <text x="${W/2}" y="${H/2-8}" text-anchor="middle" fill="#000" font-size="12" font-weight="700" font-family="'Noto Sans Tamil',sans-serif">${chartTitle}</text>
    <text x="${W/2}" y="${H/2+10}" text-anchor="middle" fill="#000" font-size="14" font-weight="900" font-family="'Noto Sans Tamil',serif">${RASHIS[mR>=0?mR:0]}</text>
    ${cells}
  </svg>`;
}

export const PDF_BASE_CSS = `*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Noto Sans Tamil',sans-serif;background:#fdf9f3;color:#1b3a6b;padding:18px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{max-width:760px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06)}
.hdr{background:linear-gradient(135deg,#ff9a3c,#f07a1f 55%,#d9610e);text-align:center;padding:20px 20px 16px;color:#ffffff}
.hdr img{width:200px;height:auto;object-fit:contain;border-radius:12px;background:#ffffff;padding:6px 10px;margin-bottom:8px}
.hdr h1{font-size:20px;font-family:'Noto Serif Tamil',serif;letter-spacing:0.5px}
.hdr .nm{font-size:17px;font-weight:700;margin-top:4px}
.hdr .sub{font-size:11px;opacity:0.9;margin-top:4px}
.body{padding:18px 22px}
.sec{margin-bottom:22px;page-break-inside:avoid;border:1px solid #efe4d6;border-radius:12px;overflow:hidden;background:#ffffff}
.sec-hd{display:flex;align-items:center;gap:8px;background:#fff7ec;color:#1b3a6b;border-left:4px solid #f07a1f;font-family:'Noto Serif Tamil',serif;font-size:13.5px;font-weight:700;padding:8px 12px}
.sec-in{padding:10px 12px}
.info-tbl{width:100%;border-collapse:collapse;font-size:11.5px}
.info-tbl td{padding:5px 8px;border-bottom:1px solid #f6efe6}.info-tbl td:first-child{color:#5a6478;font-weight:600;width:38%}
table.pt{width:100%;border-collapse:collapse;font-size:10px;border:1px solid #efe4d6;background:#ffffff}
table.pt th{background:#fff7ec;color:#1b3a6b;padding:5px 6px;text-align:left;font-size:9.5px;border-bottom:1px solid #f6c99c}
table.pt td{padding:4px 6px;border-bottom:1px solid #f6efe6}
table.pt tr.alt td{background:#fdf9f3}
.mono{font-variant-numeric:tabular-nums}
.olabox{background:#fdf9f3;border:1px solid #efe4d6;border-left:3px solid #f07a1f;border-radius:8px;padding:6px 10px;margin-bottom:6px;font-size:10.5px;page-break-inside:avoid}
.olainote{background:#fff7ec;border:1px solid #f6c99c;border-radius:8px;padding:5px 10px;margin:6px 0;font-size:9.5px;color:#3b4a66}
.charts{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.charts>div{flex:1;min-width:280px;max-width:340px;background:#ffffff;border:1px solid #efe4d6;border-radius:8px;padding:6px}
.ftr{background:#fdf9f3;color:#5a6478;text-align:center;padding:12px;font-size:9.5px;line-height:1.8;border-top:1px solid #efe4d6}
@media print{body{padding:0;background:#fff}.page{box-shadow:none;max-width:100%}.no-print{display:none!important}.sec{page-break-inside:avoid}}
.btn{position:fixed;bottom:20px;right:20px;background:linear-gradient(135deg,#ff9a3c,#f07a1f);color:#ffffff;border:none;border-radius:10px;padding:12px 24px;font-size:14px;font-weight:700;cursor:pointer;font-family:'Noto Sans Tamil',sans-serif;box-shadow:0 6px 16px rgba(232,100,26,0.28)}`;
// ஆவண அறிக்கைக்கான கூடுதல் பாணி — அதிகாரம் (புதிய பக்கம்), பொருளடக்கம், பத்தி, பெட்டி
export const PDF_DOC_CSS = `
.toc{columns:2;column-gap:18px;font-size:11px;line-height:1.9}.toc div{break-inside:avoid}
.ch{page-break-before:always;margin-top:6px}.ch:first-of-type{page-break-before:auto}
.ch-hd{background:linear-gradient(135deg,#ff9a3c,#f07a1f 55%,#d9610e);color:#fff;border-radius:12px;padding:12px 16px;margin:10px 0 14px;font-family:'Noto Serif Tamil',serif;font-size:16px;font-weight:700}
.ch-hd .ch-n{display:none}.ch-hd small{display:block;font-family:'Noto Sans Tamil',sans-serif;font-size:10px;font-weight:400;opacity:.9;margin-top:2px}
.lead{background:#fff7ec;border:1px solid #f6c99c;border-radius:10px;padding:8px 12px;font-size:11px;line-height:1.9;margin-bottom:12px}
.doc-p{font-size:11px;line-height:1.95;margin:0 0 7px;text-align:justify}
.doc-ul{margin:4px 0 8px}.doc-ul .olabox{line-height:1.8}
.box{border-radius:10px;padding:8px 12px;margin-bottom:8px;border:1px solid #efe4d6;border-left-width:4px;font-size:10.5px;line-height:1.85;page-break-inside:avoid}
.box b{display:block;font-size:11.5px;margin-bottom:2px}
.box.good{background:#e6f5e8;border-color:#cfead3;border-left-color:#1e7d32}.box.care{background:#fdecea;border-color:#f8d2cf;border-left-color:#d32f2f}
.box.neutral{background:#fff7ec;border-color:#f4dcc0;border-left-color:#c2580c}.box.info{background:#fdf9f3;border-color:#efe4d6;border-left-color:#f07a1f}
.blk-t{font-size:11.5px;font-weight:700;color:#1b3a6b;margin:8px 0 4px}
.cover{text-align:center;padding:30px 20px 10px}.cover .big{font-family:'Noto Serif Tamil',serif;font-size:26px;font-weight:700;color:#1b3a6b;margin:10px 0 4px}
.cover .meta{display:inline-block;text-align:left;background:#fff7ec;border:1px solid #f6c99c;border-radius:12px;padding:10px 18px;margin-top:14px;font-size:12px;line-height:2}
`;


// ── PDF தோற்ற அமைப்பு (2026-12-02 — உரிமையாளர்: "ஒவ்வொரு PDF-உம் தனித்துவமாக; கொடுத்த விவரம் தனிக் கட்டமாக; தலைப்புகள் தனி நிறம்") ──
// ஒவ்வொரு அறிக்கை வகைக்கும் தலைப்புப் பட்டை நிறம் (theme); பகுதித் தலைப்புகள் palette-இல் சுழற்சி (colorizeSections);
// "கொடுத்த விவரம்" பெட்டி (givenBoxHtml) எல்லா PDF-இலும் தலைப்புக்குக் கீழே.
// தலைப்புப் பட்டை = எல்லா PDF-க்கும் முதலில் உருவாக்கிய காவி (ஆரஞ்சு) gradient (உரிமையாளர் 2026-12-02: "ஹெடரில் ஆரம்பத்தில் உருவாக்கிய ஆரஞ்சு நிறம்").
// வகை வாரியான keys அப்படியே (அழைப்புகள் மாறாமல்); நிறம் ஒன்றே.
const SAFFRON = { g: ["#ff9a3c", "#f07a1f", "#d9610e"], tint: "#fff7ec", line: "#f6c99c" };
export const PDF_THEMES = { full: SAFFRON, porutham: SAFFRON, yearly: SAFFRON, marriage: SAFFRON, career: SAFFRON, wealth: SAFFRON, health: SAFFRON, education: SAFFRON };
// பகுதித் தலைப்பு நிறங்கள் — [accent, tint] (நிலை நிறங்கள் அல்ல; தலைப்புக்கு மட்டும்)
export const SEC_PALETTE = [["#f07a1f", "#fff7ec"], ["#c2607c", "#fbeef2"], ["#5565b8", "#fff7ec"], ["#1e7d32", "#e6f5e8"], ["#1f8a8a", "#e8f5f5"], ["#8a62b0", "#f4eefa"], ["#b8860b", "#fbf4e2"], ["#3b4a66", "#f1f3f7"]];
export const PDF_THEME_CSS = `
.hdr{background:linear-gradient(135deg,var(--g1,#ff9a3c),var(--g2,#f07a1f) 55%,var(--g3,#d9610e))}
.sec{--acc:#f07a1f;--tint:#fff7ec}
.sec-hd{background:var(--tint);border-left:4px solid var(--acc);color:#1b3a6b}
.sec-hd .n{display:none}
.given{border:1.5px dashed var(--g2,#f07a1f);background:var(--tint,#fff7ec);border-radius:14px;padding:12px 14px;margin:14px 0 18px;page-break-inside:avoid}
.given-hd{font-family:'Noto Serif Tamil',serif;font-size:13px;font-weight:700;color:var(--g3,#d9610e);margin-bottom:8px;display:flex;align-items:center;gap:8px}
.given-hd::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--g2,#f07a1f)}
.given-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.given-cell{background:#fff;border:1px solid var(--line,#f6c99c);border-radius:10px;padding:7px 10px}
.given-cell span{display:block;font-size:10px;color:#5a6478;font-weight:600;margin-bottom:2px}
.given-cell b{font-size:12.5px;color:#1b3a6b;font-variant-numeric:tabular-nums}
.given-sub{margin-top:8px;font-size:11px;color:#3b4a66;line-height:1.7;border-top:1px dashed var(--line,#f6c99c);padding-top:6px}
.given-sub b{color:#1b3a6b}
.given-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.given-two .given{margin:0}
@media (max-width:520px){.given-grid{grid-template-columns:1fr 1fr}.given-two{grid-template-columns:1fr}}
.olabox{display:block;padding:8px 12px;margin-bottom:8px;font-size:11.5px;line-height:1.85;border-left:3px solid var(--acc,#f07a1f)}
.olabox b{color:#1b3a6b}
.sec-in{padding:12px 14px}.sec{margin-bottom:26px}
.doc-p{margin:0 0 10px;line-height:2}.box{padding:10px 14px;margin-bottom:10px;line-height:1.9}.box b{margin-bottom:4px}
.doc-ul .olabox{margin-bottom:8px}
table.pt td{padding:6px 8px;line-height:1.6}table.pt th{padding:7px 8px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.two>div{min-width:0}
.cmp{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:11px}.cmp th{text-align:left;font-size:10.5px;color:#5a6478;padding:0 8px}
.cmp td{vertical-align:top;background:#fdf9f3;border:1px solid #efe4d6;padding:8px 10px;border-radius:10px;line-height:1.7}
.cmp td.ok{background:#e6f5e8;border-color:#cfead3;color:#1f5a41;font-weight:700}
.hero{text-align:center;margin:4px 0 14px;page-break-inside:avoid}.hero img{width:260px;max-width:60%;height:auto}
.cover .hero{margin:6px 0 4px}.cover .hero img{width:300px}
.sec-art{float:right;width:150px;height:auto;margin:0 0 10px 16px}
.sec-in .box,.sec-in .list,.sec-in table{overflow:hidden}
.sec-in::after{content:"";display:block;clear:both}
.sec-hd img.p-ico{width:40px;height:40px;object-fit:contain;margin-left:auto}
.given-icons{display:flex;gap:14px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:8px}
.given-icons div{display:flex;align-items:center;gap:6px;font-size:10.5px;color:#5a6478;font-weight:600}
.given-icons img{width:48px;height:48px;object-fit:contain}
.given-icons b{display:block;font-size:11.5px;color:#1b3a6b}
.ch-hd{display:flex;align-items:center;gap:12px}.ch-hd .ch-t{flex:1}.ch-hd img{width:56px;height:56px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,.25))}
.page.wm-on .wm1{display:block}
`;

// மங்கள அலங்காரம் — ஒவ்வொரு பக்கத்திலும் நான்கு முனையில் கையால் தடவிய மஞ்சள் (turbulence = சீரற்ற விளிம்பு, blur = மென்மை, குங்குமப் புள்ளி)
// + "சரவண பவ" பின்னணி எழுத்து. ஒரு பக்க அளவு (A4 உள்ளடக்கம் 190×277mm) SVG-ஐ body பின்னணியாக repeat-y → அச்சில் ஒவ்வொரு பக்கமும்.
// "சரவண பவ" — முகப்புப் பக்கத்தில் மட்டும் (அறிக்கையின் முதல் பக்கம்), மெல்லிய பின்னணி எழுத்து (உரிமையாளர் 2026-12-02)
const PDF_DECOR = `<div class="wm1" aria-hidden="true">சரவண பவ</div>`;
export const PDF_PAGE_CSS = `@page{size:A4;margin:10mm}
.page{position:relative}
.wm1{position:absolute;left:0;right:0;top:95mm;text-align:center;font-family:'Noto Serif Tamil',serif;font-size:64px;font-weight:700;color:#f07a1f;opacity:.08;transform:rotate(-22deg);pointer-events:none;z-index:2;letter-spacing:5px;white-space:nowrap}`;

// ── "ஹை ப்ரொஃபஷனல்" தோற்றம் (உரிமையாளர் 2026-12-02; பொருத்த PDF-இல் முதலில்): வெள்ளைத் தலைப்பு (சின்னம் இடது, தலைப்பு வலது, காவி மெல்லிய கோடு),
//    பகுதித் தலைப்பு = எண் + தலைப்பு + மெல்லிய கோடு (பெட்டி/நிறப் பின்னணி இல்லை), அட்டவணை = தலைப்பு வரிக்குக் கீழ் காவிக் கோடு, மெல்லிய zebra; அமைதியான இடைவெளி.
export const PDF_PRO_CSS = `
body{background:#fff;padding:0;color:#1e2a3b;font-family:'Noto Sans Tamil',sans-serif}
.page{max-width:190mm;margin:0 auto;border-radius:0;box-shadow:none;background:#fff}
/* தலைப்புப் பட்டை — சின்னம் இங்கே மட்டும் (வேறு எங்கும் இல்லை) */
.hdr{background:#fff;color:#1e2a3b;text-align:left;display:flex;align-items:center;gap:16px;padding:10px 0 10px;border-bottom:2.5px solid #e8641a}
.hdr img{width:60px;height:60px;object-fit:contain;background:transparent;padding:0;margin:0;border-radius:0}
.hdr .ttl{flex:1;min-width:0}
.hdr h1{font-family:'Noto Sans Tamil',sans-serif;font-size:18px;font-weight:700;letter-spacing:0;color:#1e2a3b;line-height:1.35}
.hdr .nm{font-size:13px;font-weight:700;color:#c44f0e;margin-top:2px}
.hdr .sub{font-size:10px;color:#5a6478;opacity:1;margin-top:2px}
.hdr .meta{text-align:right;font-size:9.5px;color:#5a6478;line-height:1.7;white-space:nowrap}
.hdr .meta b{display:block;color:#1e2a3b;font-weight:600;font-variant-numeric:tabular-nums}
.body{padding:12px 0 4px;counter-reset:sec}
.wm1{display:none}
/* முகப்புப் படம் + தலைப்பு (சின்னம் இல்லை) */
.hero{text-align:center;margin:2px 0 12px}.hero img{width:230px;max-width:55%}
.cover{text-align:center;padding:10px 0 6px;border-bottom:1px solid #eceff3;margin-bottom:12px}
.cover .hero{margin:0 0 6px}.cover .hero img{width:280px}
.cover .big{font-family:'Noto Sans Tamil',sans-serif;font-size:22px;font-weight:700;color:#1e2a3b;margin:4px 0 2px}
.cover .who{font-size:14px;font-weight:600;color:#c44f0e}
.cover .tag{display:inline-block;margin-top:8px;font-size:10px;color:#5a6478;background:#f5f6f8;border:1px solid #e6e9ee;border-radius:999px;padding:3px 12px}
/* கொடுத்த விவரம் — கணினி வடிவக் கட்டம் */
.given{border:1px solid #e6e9ee;border-left:4px solid #e8641a;background:#fff;border-radius:8px;padding:10px 12px;margin:0 0 14px;page-break-inside:avoid}
.given-hd{font-family:'Noto Sans Tamil',sans-serif;font-size:11px;font-weight:700;color:#5a6478;letter-spacing:.3px;margin-bottom:8px;text-transform:none}.given-hd::before{display:none}
.given-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border:1px solid #eceff3;border-radius:6px;overflow:hidden}
.given-cell{border:none;border-right:1px solid #eceff3;border-bottom:1px solid #eceff3;border-radius:0;padding:6px 10px;background:#fff;margin:0 -1px -1px 0}
.given-two .given-grid{grid-template-columns:1fr 1fr}
.given-cell span{font-size:9px;color:#5a6478;font-weight:600;letter-spacing:.2px;margin-bottom:1px}.given-cell b{font-size:12px;color:#1e2a3b}
.given-sub{border-top:none;background:#f8f9fb;border-radius:6px;padding:6px 10px;margin-top:8px;font-size:10.5px;color:#3b4a66;line-height:1.8}
.given-sub b{color:#1e2a3b;font-weight:700}
.given-icons{margin-top:8px;justify-content:flex-start;gap:10px}
.given-icons div{background:#fff7ee;border:1px solid #ffd6bc;border-radius:999px;padding:3px 12px 3px 4px;font-size:10px;color:#5a6478;font-weight:600}
.given-icons img{width:34px;height:34px}.given-icons b{font-size:11.5px;color:#1e2a3b}
.given-two{gap:12px;margin:0 0 14px}
/* பகுதி = எண் பதக்கம் + தலைப்பு + மெல்லிய கோடு */
.sec{border:none;border-radius:0;margin:0 0 20px;background:transparent}
.sec-hd{background:transparent;border-left:none;border-bottom:1px solid #e6e9ee;padding:4px 0 7px;font-family:'Noto Sans Tamil',sans-serif;font-size:13px;font-weight:700;color:#1e2a3b;counter-increment:sec;gap:10px}
.sec-hd span::before{content:counter(sec,decimal-leading-zero);display:inline-block;min-width:26px;text-align:center;background:var(--acc,#e8641a);color:#fff;font-size:10px;font-weight:700;letter-spacing:.5px;border-radius:4px;padding:2px 6px;margin-right:10px;vertical-align:1px;font-family:'Noto Sans Tamil',sans-serif}
.ch{counter-reset:sec}
.sec-in{padding:10px 0 0}
/* அதிகாரத் தலைப்பு — வெளிர் பட்டை, இடது நிறக் கோடு, பெரிய எண் */
.ch-hd{background:var(--tint,#fff7ee)!important;color:#1e2a3b;border-radius:8px;border-left:6px solid var(--acc,#e8641a);padding:10px 14px;margin:8px 0 12px;font-family:'Noto Sans Tamil',sans-serif;font-size:16px;font-weight:700}
.ch-hd .ch-n{display:block;font-size:26px;font-weight:800;color:var(--acc,#e8641a);line-height:1;min-width:40px;font-variant-numeric:tabular-nums}
.ch-hd small{color:#5a6478;opacity:1;font-size:9.5px;margin-top:3px}
.ch-hd img{width:50px;height:50px;filter:none}
.lead{background:#f8f9fb!important;border:1px solid #e6e9ee!important;border-radius:8px;padding:9px 12px;font-size:11px;line-height:1.9;margin-bottom:12px;color:#3b4a66}
/* பொருளடக்கம் — இரு நெடுவரிசைக் கட்டம் */
.toc{columns:2;column-gap:14px;font-size:10.5px;line-height:1.6}
.toc div{display:flex;gap:8px;align-items:baseline;padding:5px 8px;border-bottom:1px solid #eceff3;break-inside:avoid}
.toc div span{min-width:22px;font-variant-numeric:tabular-nums}
/* உரை */
.doc-p{font-size:11px;line-height:1.95;margin:0 0 8px;text-align:left;color:#1e2a3b}
.blk-t{font-size:11.5px;font-weight:700;color:#1e2a3b;margin:10px 0 5px;display:flex;align-items:center;gap:6px}
.blk-t::before{content:"";width:4px;height:12px;background:var(--acc,#e8641a);border-radius:2px}
/* காரணி வரிசைகள் — இடது நிறக் குறி + மெல்லிய பிரிப்பு */
.olabox{background:#fff;border:none;border-left:3px solid var(--acc,#e8641a);border-bottom:1px solid #f0f2f5;border-radius:0;padding:5px 10px;margin:0 0 5px;font-size:11px;line-height:1.8;color:#1e2a3b}
.olabox b{color:#1e2a3b}
.doc-ul{border:1px solid #eceff3;border-radius:6px;padding:4px 6px 0;margin:4px 0 10px}.doc-ul .olabox{margin-bottom:4px}.doc-ul .olabox:last-child{border-bottom:none}
.olainote{background:#f8f9fb;border:1px solid #e6e9ee;border-radius:6px;color:#3b4a66;font-size:10px;padding:6px 10px;margin:6px 0}
/* தீர்ப்புப் பெட்டிகள் — நிலைச் சில்லு + வெளிர் நிறம் */
.box{position:relative;border:1px solid #e6e9ee;border-left:5px solid #e8641a;border-radius:8px;background:#fff;padding:10px 14px 10px 14px;line-height:1.85;font-size:11.5px;margin-bottom:10px;color:#1e2a3b}
.box::before{display:inline-block;font-size:9px;font-weight:700;letter-spacing:.3px;border-radius:999px;padding:1px 8px;margin-bottom:5px;color:#fff;background:#7d6a3f}
.box b{font-size:12.5px;margin:0 0 3px;color:#1e2a3b}
.box.good{background:#f3faf5;border-left-color:#2e7d5b}.box.good::before{content:"சாதகம்";background:#2e7d5b}
.box.care{background:#fdf4f3;border-left-color:#c0564f}.box.care::before{content:"கவனம்";background:#c0564f}
.box.neutral{background:#fbf8f1;border-left-color:#b8860b}.box.neutral::before{content:"நடுநிலை";background:#9a7a2a}
.box.info{background:#f8f9fb;border-left-color:#5a6478}.box.info::before{content:"குறிப்பு";background:#5a6478}
/* அட்டவணைகள் */
table.pt{border:1px solid #e6e9ee;border-radius:6px;overflow:hidden;font-size:10.5px;border-collapse:separate;border-spacing:0}
table.pt th{background:#f4f6f9;color:#3b4a66;font-size:9.5px;font-weight:700;border-bottom:1px solid #dfe3e9;padding:6px 8px;letter-spacing:.2px}
table.pt td{padding:6px 8px;border-bottom:1px solid #eef0f3;line-height:1.55;font-variant-numeric:tabular-nums}
table.pt tr:last-child td{border-bottom:none}table.pt tr.alt td{background:#fafbfd}
.info-tbl{border:1px solid #e6e9ee;border-radius:6px;overflow:hidden}.info-tbl td{border-bottom:1px solid #eef0f3}.info-tbl td:first-child{background:#f8f9fb;color:#3b4a66}
.two{gap:14px}
.charts{gap:14px}.charts>div{border:1px solid #e6e9ee;border-radius:8px;padding:8px;max-width:330px;background:#fff}
.sub-h{font-size:11.5px;font-weight:700;color:#1e2a3b;margin:12px 0 5px;padding:4px 8px;background:#f4f6f9;border-radius:4px;border-left:3px solid var(--acc,#e8641a)}
.sec-art{width:140px;margin:0 0 8px 16px;border-radius:8px}
.sec-hd img.p-ico{width:36px;height:36px}
.ftr{background:#fff;border-top:2px solid #e8641a;color:#5a6478;font-size:9.5px;padding:9px 0;display:flex;justify-content:space-between;gap:12px;text-align:left;line-height:1.6}
.ftr span:last-child{text-align:right}
@media print{.sec{page-break-inside:auto}table.pt tr{page-break-inside:avoid}.charts,.given-two,.box,.ch-hd,.given,.olabox{page-break-inside:avoid}.sec-hd,.sub-h,.blk-t{page-break-after:avoid}}
`;

const esc2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/** 12-மணி நேரத்தைத் தமிழில் — "09:15 மாலை" / "12:17 காலை"; காலி எனில் "—" */
export const tobTa = (tob, ampm) => (tob ? `${tob} ${ampm === "PM" ? "மாலை" : "காலை"}` : "—");
/**
 * "கொடுத்த விவரம்" பெட்டி. given = { name, dob, tob, ampm, pob, gender } (பயனர் தட்டச்சு செய்தவை அப்படியே);
 * derived = [[label, value], …] (லக்னம், ராசி, நட்சத்திரம் …); opts.title, opts.accent/tint/line (ஒரு நபர் அட்டைக்குத் தனி நிறம்);
 * opts.icons = [{label, name, src}] — லக்ன/சந்திர ராசிச் சின்னங்கள் (rasiArtUrl) கீழ் வரிசையில்
 */
export function givenBoxHtml(given = {}, derived = [], opts = {}) {
  const cells = [["பெயர்", given.name || "—"], ["பிறந்த தேதி", given.dob || "—"], ["பிறந்த நேரம்", tobTa(given.tob, given.ampm)], ["பிறந்த இடம்", given.pob || "— (சென்னை எனக் கொள்ளப்பட்டது)"], given.gender ? ["பாலினம்", given.gender] : null, given.extra ? [given.extra[0], given.extra[1]] : null].filter(Boolean);
  const style = opts.accent ? ` style="--g2:${opts.accent};--g3:${opts.accent};--tint:${opts.tint || "#fff"};--line:${opts.line || "#efe4d6"}"` : "";
  const icons = (opts.icons || []).filter((x) => x && x.src);
  const iconsHtml = icons.length ? `<div class="given-icons">${icons.map((x) => `<div><img src="${esc2(x.src)}" alt=""/><span><b>${esc2(x.name || "")}</b>${esc2(x.label || "")}</span></div>`).join("")}</div>` : "";
  return `<div class="given"${style}><div class="given-hd">${esc2(opts.title || "கொடுத்த விவரம்")}</div><div class="given-grid">${cells.map(([k, v]) => `<div class="given-cell"><span>${esc2(k)}</span><b>${esc2(v)}</b></div>`).join("")}</div>${derived.length ? `<div class="given-sub">${derived.map(([k, v]) => `${esc2(k)}: <b>${esc2(v)}</b>`).join(" · ")}</div>` : ""}${iconsHtml}</div>`;
}
/** கொடுத்த விவரப் பெட்டிக்கான ராசிச் சின்னங்கள்: லக்ன ராசி + சந்திர ராசி (இருந்தால்) */
export function rasiIcons(lagnaName, moonName, origin = "") {
  return [["லக்னம்", lagnaName], ["ராசி", moonName]].map(([label, name]) => ({ label, name, src: rasiArtUrl(name, origin) })).filter((x) => x.src);
}
/** உடலில் உள்ள ஒவ்வொரு `<div class="sec">`-க்கும் palette நிறம் + வரிசை எண் (தலைப்பில்) */
export function colorizeSections(html) {
  let i = 0;
  return html.replace(/<div class="sec"(?![^>]*--acc)([^>]*)>(\s*<div class="sec-hd"><span>)/g, (m, attrs, hd) => {
    const [acc, tint] = SEC_PALETTE[i % SEC_PALETTE.length]; i += 1;
    return `<div class="sec"${attrs} style="--acc:${acc};--tint:${tint}">${hd}<i class="n">${i}</i>`;
  });
}

// ── திருமணப் பொருத்த PDF — முகப்புப் பக்கம் (2026-12-03; உரிமையாளர் தந்த மாதிரிப் படம்): க்ரீம் பின்னணி + தலைப்புப் படம் (கோயில்/ராசி வட்டம்/மாலை கைகள்)
//    + மரூன்-தங்கத் தலைப்புப் பலகை + மாப்பிள்ளை (நீலம்) / மணமகள் (ரோஜா) அட்டைகள் + பத்து பொருத்த அட்டவணை + கலசம் + "பொருத்தம் முடிவு" + அறிக்கை உள்ளடக்கப் பட்டியல்
//    + "முக்கிய கருத்து" / "ஆலோசனை" + மரூன்-தங்க அலங்கார எல்லை. படங்கள் `public/pdf/porutham/` (Canva; சின்னம் தலைப்புப் பட்டையில் மட்டும் — நமது S Astro).
//    அடுத்த பக்கங்கள்: அதே க்ரீம் பின்னணியில் (bg.webp) ஏற்கனவே உள்ள 7 பகுதிகள், ஒவ்வொன்றும் தனி நிற அட்டை.
export const PDF_PORUTHAM_CSS = `
@page{size:A4;margin:0}
html{background:#fff8ea url(PBG) center top/210mm auto repeat-y;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{background:transparent;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{background:transparent;max-width:none;padding:8mm 10mm 10mm}
.hdr{border-bottom:2.5px solid #8b1538;background:transparent}
.hdr h1{color:#6b0f2a}.hdr .nm{color:#8b1538}
/* அடுத்த பக்கங்கள் — முகப்பின் அதே வடிவமைப்பு: மரூன் தலைப்புப் பட்டை + தங்க எண், தங்க விளிம்பு அட்டைகள், மரூன் அட்டவணைத் தலைப்பு, ஆண் நீலம் / பெண் ரோஜா */
.sec{background:#fff;border:1px solid #e3cfa6;border-radius:10px;padding:0 0 2px;margin-bottom:16px;overflow:hidden;page-break-inside:auto}
.sec-hd{page-break-after:avoid}.sec-in>*{page-break-inside:avoid}.two,.charts,table.pt,.box,.olabox,.olainote{page-break-inside:avoid}
.sub-h.groom span,.sub-h.bride span{color:#ffe9c2!important}
.sub-h{page-break-after:avoid}.sub-h+table,.sub-h+div{page-break-before:avoid}
.end-border{page-break-before:avoid}
.sec-hd{margin:0;padding:7px 12px;background:linear-gradient(90deg,#9a1b42,#6b0f2a)!important;border-left:none;border-bottom:2px solid #c9962b;border-radius:10px 10px 0 0;color:#fff3d6;font-size:13px}
.sec-hd span{color:#fff3d6}
.sec-hd span::before{background:#c9962b;color:#4a0a1e;border-radius:4px}
.sec-in{padding:10px 12px}
.sub-h{background:#f7eedc;color:#6b0f2a;border-left:3px solid #c9962b;border-radius:6px;font-size:11.5px}
.sub-h.groom{background:linear-gradient(90deg,#1f4e9c,#2f6ec4);color:#fff;border-left-color:#c9962b}
.sub-h.bride{background:linear-gradient(90deg,#b8456e,#d4668c);color:#fff;border-left-color:#c9962b}
.blk-t{color:#6b0f2a}.blk-t::before{background:#c9962b}
table.pt{border:1px solid #e3cfa6;border-radius:8px}
table.pt th{background:#6b0f2a;color:#ffe9c2;border-bottom:1px solid #c9962b;font-size:10px}
table.pt td{border-bottom:1px solid #f1e6d2}
table.pt tr.alt td,table.pt tr:nth-child(even) td{background:#fcf7ec}
.olabox{background:#fffdf7;border-left:3px solid #c9962b;border-bottom:1px solid #f1e6d2;color:#1e2a3b}
.doc-ul{border-color:#e3cfa6}
.olainote{background:#fcf7ec;border:1px solid #e3cfa6;color:#5a3a1a}
.box{border-color:#e3cfa6;border-left-width:5px}
.box.good{border-left-color:#2e7d5b}.box.care{border-left-color:#c0564f}.box.neutral{border-left-color:#c9962b}.box.neutral::before{background:#9a7a2a}
.charts>div{background:#fff;border:1px solid #e3cfa6;border-radius:10px}
.ftr{border-top:2px solid #8b1538;color:#6b5a3a;background:transparent}
.end-border{height:14mm;background:url(PBORDER) center/auto 14mm repeat-x;border-radius:4px;margin:4px 0 6px}
.hero{display:none}
/* முகப்புப் பக்கம் — உரிமையாளர் தந்த மாதிரிப் படத்தின் அமைப்பு (2026-12-03): முழு அகலப் பதாகை + கவச வடிவத் தலைப்புப் பலகை (நமது சின்னம் மேலே),
   மாப்பிள்ளை/மணமகள் அட்டைகள் (மாத்திரைத் தலைப்பு + வட்ட உருவம் + புள்ளிக்கோட்டு வரிகள்), பத்துப் பொருத்த அட்டவணை, கலசம் + மதிப்பெண் + பச்சை முடிவுச் சில்லு,
   வலது "இந்த அறிக்கையில் இடம்பெறும் விவரங்கள்" நெடுவரிசை, கீழே இரு குறிப்புப் பெட்டிகள், அலங்கார எல்லை. .page-க்கு வெளியே (முழு அகலம்). */
.pcover{position:relative;width:210mm;height:291mm;box-sizing:border-box;overflow:hidden;page-break-after:always;margin:0 auto;padding:0 7mm 20mm;display:flex;flex-direction:column;color:#1e2a3b;font-size:10.5px;--mar:#8b1538;--mar2:#5c0a22;--gold:#c9962b;--gold2:#e8c36a}
.pc-banner{position:relative;margin:0 -7mm;height:66mm;flex-shrink:0;background:#f7ecd6 url(PBANNER) center/cover no-repeat}
.pc-banner::after{content:"";position:absolute;left:0;right:0;bottom:0;height:12mm;background:linear-gradient(180deg,rgba(255,248,234,0),rgba(255,248,234,.95))}
.pc-plate{position:absolute;left:50%;top:7mm;transform:translateX(-50%);width:100mm;height:55mm;text-align:center;color:#fff}
.pc-plate .shape{position:absolute;left:0;top:0;width:100%;height:100%}
.pc-badge{position:absolute;left:50%;top:-5mm;transform:translateX(-50%);width:15mm;height:15mm;border-radius:50%;background:#fff7ee;border:2.5px solid var(--gold);box-shadow:0 1px 4px rgba(0,0,0,.3);overflow:hidden;z-index:2}
.pc-badge img{width:100%;height:100%;object-fit:contain;padding:0.6mm;box-sizing:border-box;display:block}
.pc-plate .tx{position:relative;padding-top:11mm;z-index:1}
.pc-plate h2{font-size:28px;line-height:1.2;font-weight:700;color:#f6d77c;text-shadow:0 1px 2px rgba(0,0,0,.45);letter-spacing:.5px}
.pc-plate h2 b{display:block;font-size:31px;font-weight:700}
.pc-plate p{font-size:10px;color:#fff;line-height:1.45;margin-top:2.5mm;font-weight:600}
.pc-body{display:grid;grid-template-columns:1fr 58mm;gap:5mm;flex:1;margin-top:2mm;min-height:0}
.pc-left{display:flex;flex-direction:column;gap:5mm;min-width:0}
.pc-cards{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.pc-card{position:relative;padding-top:6mm}
.pc-ch{position:absolute;top:0;left:0;right:0;height:12mm;border-radius:999px;display:flex;align-items:center;justify-content:center;padding-left:13mm;color:#fff;font-weight:700;font-size:13px;box-shadow:0 1px 3px rgba(0,0,0,.25);z-index:1}
.pc-card.groom .pc-ch{background:linear-gradient(90deg,#1b3f8a,#2a63c0)}
.pc-card.bride .pc-ch{background:linear-gradient(90deg,#a63a63,#d05a88)}
.pc-av{position:absolute;left:-1.5mm;top:-1.5mm;width:15mm;height:15mm;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;z-index:2}
.pc-av svg{width:72%;height:72%}
.pc-cb{border-radius:9px;padding:8.5mm 3mm 2.5mm 3.5mm;background:#eef2fa;border:1px solid #d7deea}
.pc-card.bride .pc-cb{background:#fbeef3;border-color:#ecd3dd}
.pc-row{display:flex;gap:1.5mm;padding:1.1mm 0;font-size:10.5px;line-height:1.4;align-items:flex-end}
.pc-row .k{width:21mm;font-weight:700;color:#1e2a3b;flex-shrink:0}
.pc-row .c{width:2.5mm;font-weight:700;flex-shrink:0}
.pc-row .v{flex:1;min-width:0;border-bottom:1.3px dotted #7a6a58;font-weight:600;color:#1e2a3b;padding-bottom:.5px;min-height:4mm;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pc-mid{display:grid;grid-template-columns:1.3fr 1fr;gap:5mm;flex:1;align-items:start}
.pc-pill{display:inline-block;white-space:nowrap;padding:1.8mm 7mm;border-radius:999px;background:linear-gradient(90deg,#9a1b42,#5c0a22);color:#fff;font-weight:700;font-size:13px;box-shadow:0 1px 3px rgba(0,0,0,.3);border:1.5px solid var(--gold2);line-height:1.4}
.pc-ten{position:relative;padding-top:5mm}
.pc-ten>.pc-pill{position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:1}
.pc-tbox{background:#fff;border:2px solid var(--gold);border-radius:10px;padding:7mm 2.5mm 2.5mm;box-sizing:border-box}
.pc-ten table{width:100%;border-collapse:collapse;font-size:11px}
.pc-ten th{background:#f3e3c3;color:#5c0a22;font-weight:700;padding:1.6mm 2mm;text-align:left;border-bottom:1px solid #e3cfa6}
.pc-ten th:first-child{border-radius:6px 0 0 0}.pc-ten th:last-child{border-radius:0 6px 0 0}
.pc-ten td{padding:1.35mm 2mm;border-bottom:1px solid #f1e6d2;font-weight:600;line-height:1.45}
.pc-ten tr:last-child td{border-bottom:none}
.pc-ten td:first-child{color:#1b3f8a;text-align:center;width:11mm;font-weight:700;font-variant-numeric:tabular-nums}
.pc-ten td:last-child,.pc-ten th:last-child{text-align:center;width:13mm}
.pc-ten .ok svg{width:17px;height:17px;vertical-align:middle}
.pc-ten .no{color:#c0392b;font-weight:900;font-size:17px;line-height:1}
.pc-res{display:flex;flex-direction:column;align-items:center;text-align:center}
.pc-kal{width:36mm;height:auto;display:block;margin:-3mm auto 0}
.pc-res>.pc-pill{position:relative;z-index:1;margin:0 0 -4mm}
.pc-sbox{background:#fff;border:2px solid var(--gold);border-radius:10px;padding:6mm 2.5mm 2.5mm;width:100%;box-sizing:border-box}
.pc-sl{font-size:12.5px;font-weight:700;color:#5c0a22}
.pc-score{display:flex;align-items:center;justify-content:center;gap:1.5mm;margin:1mm 0 2.5mm}
.pc-score svg{width:9mm;height:12mm;flex-shrink:0}
.pc-score b{font-size:30px;font-weight:700;color:#c0392b;font-variant-numeric:tabular-nums;line-height:1}
.pc-score b s{text-decoration:none;color:var(--gold);padding:0 1.5mm}.pc-score b i{font-style:normal;color:#1b3f8a}
.pc-verd{display:flex;align-items:center;gap:2.5mm;background:linear-gradient(90deg,#1e7d3a,#2f9a4c);color:#fff;border-radius:999px;padding:1.8mm 4mm 1.8mm 2.2mm;font-weight:700;font-size:11.5px;line-height:1.35;text-align:left;border:1.5px solid #cfe9d5}
.pc-verd.care{background:linear-gradient(90deg,#9a7a2a,#b8963a)}.pc-verd.bad{background:linear-gradient(90deg,#a63232,#c04848)}
.pc-verd .ck{width:9mm;height:9mm;flex-shrink:0;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}
.pc-verd .ck svg{width:6.5mm;height:6.5mm}
.pc-list{background:#fff;border:2px solid var(--gold);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;align-self:stretch}
.pc-list .lh{background:linear-gradient(180deg,#9a1b42,#5c0a22);color:#fff;text-align:center;font-weight:700;font-size:13.5px;line-height:1.45;padding:3mm 3mm;border-bottom:2px solid var(--gold)}
.pc-list ul{list-style:none;margin:0;padding:1mm 3mm;flex:1;display:flex;flex-direction:column;justify-content:space-evenly}
.pc-list li{display:flex;align-items:center;gap:2.5mm;padding:1.6mm 0;font-size:10.5px;font-weight:700;color:#2a1e14;line-height:1.35}
.pc-list li+li{border-top:1px solid #f1e6d2}
.pc-list svg{width:8mm;height:8mm;flex-shrink:0}
.pc-bottom{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:5mm;flex-shrink:0}
.pc-note{position:relative;padding-top:5mm}
.pc-note>.pc-pill{position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:1}
.pc-note .ic{position:absolute;left:2mm;top:-1.5mm;width:13mm;height:13mm;z-index:2}
.pc-nb{background:#fff;border:2px solid var(--gold);border-radius:10px;padding:6.5mm 4mm 3mm;text-align:center;font-size:11px;font-weight:600;line-height:1.7;color:#2a1e14;min-height:26mm;box-sizing:border-box}
.pc-nb p{margin:0}
.pc-border{position:absolute;left:0;right:0;bottom:0;height:18mm;background:url(PBORDER) center/auto 18mm repeat-x}
@media print{.pcover{page-break-after:always}}
`;
const PC_ICONS = {
  groom: `<svg viewBox="0 0 48 48" fill="none"><path d="M13 12c0-6 22-6 22 0l1 5H12z" fill="#1b3f8a"/><path d="M15 11h18l.6 4H14.4z" fill="#2a63c0"/><circle cx="24" cy="24" r="8" fill="#1b3f8a"/><path d="M7 45c0-10 7-14 17-14s17 4 17 14z" fill="#1b3f8a"/></svg>`,
  bride: `<svg viewBox="0 0 48 48" fill="none"><path d="M12 25c0-13 24-13 24 0v6H12z" fill="#a63a63"/><circle cx="24" cy="24" r="8" fill="#d05a88"/><path d="M7 45c0-10 7-14 17-14s17 4 17 14z" fill="#a63a63"/><circle cx="24" cy="12" r="1.8" fill="#f6d77c"/></svg>`,
  rings: `<svg viewBox="0 0 48 48" fill="none"><path d="M6 26l9-9 7 2 6-3 10 10-4 4-5-4-4 3-5-2-5 5z" fill="#f1c9a0" stroke="#b07a3a" stroke-width="1.5" stroke-linejoin="round"/><circle cx="17" cy="30" r="7" stroke="#c9962b" stroke-width="3"/><circle cx="30" cy="30" r="7" stroke="#c9962b" stroke-width="3"/><circle cx="23.5" cy="20" r="2" fill="#c0392b"/></svg>`,
  chart: `<svg viewBox="0 0 48 48" fill="none" stroke="#8b1538" stroke-width="2"><rect x="5" y="5" width="38" height="38" rx="2" fill="#fff7ec"/><path d="M5 5l38 38M43 5L5 43M24 5l19 19-19 19L5 24z"/><circle cx="24" cy="24" r="3" fill="#c9962b" stroke="none"/></svg>`,
  shield: `<svg viewBox="0 0 48 48" fill="none"><path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" fill="#8b1538" stroke="#c9962b" stroke-width="2.5"/><path d="M16 24l6 6 10-12" stroke="#ffe9c2" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  couple: `<svg viewBox="0 0 48 48" fill="none"><circle cx="16" cy="15" r="6" fill="#1b3f8a"/><path d="M4 40c0-9 5-13 12-13s12 4 12 13z" fill="#1b3f8a"/><circle cx="33" cy="15" r="6" fill="#d05a88"/><path d="M21 40c0-9 5-13 12-13s12 4 12 13z" fill="#d05a88"/><path d="M24 22c-3-4-8-2-6 2 1 2 6 5 6 5s5-3 6-5c2-4-3-6-6-2z" fill="#c0392b"/></svg>`,
  heart: `<svg viewBox="0 0 48 48" fill="none"><path d="M24 42S6 30 6 17c0-6 4-10 9-10 4 0 7 2 9 5 2-3 5-5 9-5 5 0 9 4 9 10 0 13-18 25-18 25z" fill="#d04a5a"/><path d="M12 22h7l3-6 4 12 3-6h7" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  calendar: `<svg viewBox="0 0 48 48" fill="none"><rect x="5" y="9" width="38" height="34" rx="4" fill="#fff" stroke="#8b1538" stroke-width="2.5"/><rect x="5" y="9" width="38" height="9" rx="4" fill="#8b1538"/><path d="M15 5v8M33 5v8" stroke="#8b1538" stroke-width="3" stroke-linecap="round"/><path d="M12 25h5v5h-5zM21 25h5v5h-5zM30 25h5v5h-5zM12 34h5v5h-5zM21 34h5v5h-5z" fill="#c9962b"/></svg>`,
  clock: `<svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="26" r="16" fill="#fff7ec" stroke="#8b1538" stroke-width="2.5"/><path d="M24 15v11l7 5" stroke="#8b1538" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 6l-6 5M34 6l6 5" stroke="#c9962b" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="26" r="2" fill="#c9962b"/></svg>`,
  scroll: `<svg viewBox="0 0 48 48" fill="none"><path d="M12 8h26v34H12z" fill="#fff3d6" stroke="#b07a3a" stroke-width="2"/><rect x="6" y="6" width="12" height="8" rx="4" fill="#c9962b"/><rect x="30" y="36" width="12" height="8" rx="4" fill="#c9962b"/><path d="M18 18h14M18 24h14M18 30h8" stroke="#8b1538" stroke-width="2" stroke-linecap="round"/></svg>`,
  lamp: `<svg viewBox="0 0 48 48" fill="none"><path d="M24 6c4 5 6 9 6 13a6 6 0 0 1-12 0c0-4 2-8 6-13z" fill="#f2a92b"/><path d="M24 12c2 3 3 5 3 7a3 3 0 0 1-6 0c0-2 1-4 3-7z" fill="#fff3b0"/><path d="M10 28h28l-4 6H14z" fill="#c9962b"/><path d="M14 34h20v4H14z" fill="#a8761c"/><path d="M8 40h32v3H8z" fill="#c9962b"/></svg>`,
  tick: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6" stroke="#1e8a3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  tickw: `<svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7" stroke="#1e7d3a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  laurelL: `<svg viewBox="0 0 30 40" fill="#c9962b"><path d="M26 38c-10-2-18-10-20-24 3 4 5 9 6 14-3-6-4-12-2-18 2 5 3 10 3 15-1-6 0-11 3-16 1 6 1 11 0 16 2-5 4-9 8-12-1 6-3 11-6 15 4-3 7-5 11-6-3 5-7 9-12 11 4-1 8-1 12 0-5 3-10 4-15 3 4 2 8 4 12 2z"/></svg>`,
  laurelR: `<svg viewBox="0 0 30 40" fill="#c9962b"><path d="M4 38c10-2 18-10 20-24-3 4-5 9-6 14 3-6 4-12 2-18-2 5-3 10-3 15 1-6 0-11-3-16-1 6-1 11 0 16-2-5-4-9-8-12 1 6 3 11 6 15-4-3-7-5-11-6 3 5 7 9 12 11-4-1-8-1-12 0 5 3 10 4 15 3-4 2-8 4-12 2z"/></svg>`,
};
const PC_SHIELD = `<svg class="shape" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="pcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a81e4b"/><stop offset="1" stop-color="#5c0a22"/></linearGradient></defs><path d="M200 4C225 4 240 22 252 30L318 30C350 30 364 44 364 76L364 100L372 110L364 120L364 160C364 192 350 206 318 206L252 206C240 214 225 218 200 218C175 218 160 214 148 206L82 206C50 206 36 192 36 160L36 120L28 110L36 100L36 76C36 44 50 30 82 30L148 30C160 22 175 4 200 4Z" fill="url(#pcg)" stroke="#d9a93a" stroke-width="5" stroke-linejoin="round"/><path d="M200 4C225 4 240 22 252 30L318 30C350 30 364 44 364 76L364 100L372 110L364 120L364 160C364 192 350 206 318 206L252 206C240 214 225 218 200 218C175 218 160 214 148 206L82 206C50 206 36 192 36 160L36 120L28 110L36 100L36 76C36 44 50 30 82 30L148 30C160 22 175 4 200 4Z" transform="translate(200 111) scale(.94 .9) translate(-200 -111)" fill="none" stroke="#f1d58a" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
/** முகப்பின் "இந்த அறிக்கையில் இடம்பெறும் விவரங்கள்" — PDF-இல் உண்மையில் உள்ள பகுதிகள் மட்டும் */
export const PORUTHAM_CONTENTS = [["rings", "பத்துப் பொருத்தம் · 36 குணம் – மதிப்பெண்"], ["chart", "ராசிக் கட்டங்கள் – கிரக நிலைகள் (நவாம்சம் உட்பட)"], ["shield", "செவ்வாய் · கால சர்ப்பம் · நாடி · ரஜ்ஜு தோஷம்"], ["couple", "திருமண பாவ ஆய்வு"], ["heart", "துணை இயல்பு"], ["calendar", "தசா–புக்தி ஒப்பீடு"], ["clock", "திருமணத்துக்குச் சாதகமான காலம்"], ["scroll", "சாதகம் / கவனம் சுருக்கம்"]];
/**
 * பொருத்த PDF முகப்புப் பக்கம் (உரிமையாளர் மாதிரிப் படத்தின் அமைப்பு).
 * d = { groom:{name,dob,tob,pob,rasi,nak}, bride:{...}, results:[{name, ok}], score, max, verdict:{label,tone}, intro, advice }
 */
export function poruthamCoverHtml(d, origin = "") {
  const img = (n) => `${origin}/pdf/porutham/${n}.webp`;
  const card = (p, who) => `<div class="pc-card ${who}"><div class="pc-av">${PC_ICONS[who]}</div><div class="pc-ch">${who === "groom" ? "மாப்பிள்ளை விவரம்" : "மணமகள் விவரம்"}</div><div class="pc-cb">${[["பெயர்", p.name], ["ஜனன தேதி", p.dob], ["ஜனன நேரம்", p.tob], ["பிறந்த இடம்", p.pob], ["ராசி", p.rasi], ["நட்சத்திரம்", p.nak]].map(([k, v]) => `<div class="pc-row"><span class="k">${esc2(k)}</span><span class="c">:</span><span class="v">${esc2(v || "")}</span></div>`).join("")}</div></div>`;
  const rows = (d.results || []).map((r, i) => `<tr><td>${i + 1}</td><td>${esc2(r.name)}</td><td>${r.ok ? `<span class="ok">${PC_ICONS.tick}</span>` : `<span class="no">–</span>`}</td></tr>`).join("");
  const tone = d.verdict && d.verdict.tone === "good" ? "good" : d.verdict && d.verdict.tone === "care" ? "care" : "bad";
  return `<div class="pcover">
<div class="pc-banner" style="background-image:url('${esc2(img("banner"))}')"><div class="pc-plate">${PC_SHIELD}<div class="pc-badge"><img src="${esc2(origin)}/logo/sathya-astro.webp" alt=""/></div><div class="tx"><h2>திருமண<b>பொருத்தம்</b></h2><p>ஜாதக அடிப்படையிலான<br>திருமண வாழ்வு இணைப்பாய்வு</p></div></div></div>
<div class="pc-body"><div class="pc-left">
<div class="pc-cards">${card(d.groom || {}, "groom")}${card(d.bride || {}, "bride")}</div>
<div class="pc-mid"><div class="pc-ten"><span class="pc-pill">பத்து பொருத்தங்கள் – மதிப்பீடு</span><div class="pc-tbox"><table><thead><tr><th>எண்</th><th>பொருத்தம்</th><th>நிலை</th></tr></thead><tbody>${rows}</tbody></table></div></div>
<div class="pc-res"><img class="pc-kal" src="${esc2(img("kalasam"))}" alt=""/><span class="pc-pill">பொருத்தம் முடிவு</span><div class="pc-sbox"><div class="pc-sl">மொத்த மதிப்பெண்</div><div class="pc-score">${PC_ICONS.laurelL}<b>${esc2(d.score)}<s>/</s><i>${esc2(d.max)}</i></b>${PC_ICONS.laurelR}</div>${d.verdict ? `<div class="pc-verd ${tone}"><span class="ck">${PC_ICONS.tickw}</span><span>${esc2(d.verdict.label)}</span></div>` : ""}</div></div></div>
</div>
<div class="pc-list"><div class="lh">இந்த அறிக்கையில்<br>இடம்பெறும் விவரங்கள்</div><ul>${PORUTHAM_CONTENTS.map(([k, t]) => `<li>${PC_ICONS[k]}<span>${esc2(t)}</span></li>`).join("")}</ul></div></div>
<div class="pc-bottom"><div class="pc-note"><span class="ic">${PC_ICONS.scroll}</span><span class="pc-pill">முக்கிய கருத்து</span><div class="pc-nb"><p>${esc2(d.intro || "")}</p></div></div><div class="pc-note"><span class="ic">${PC_ICONS.lamp}</span><span class="pc-pill">ஆலோசனை</span><div class="pc-nb"><p>${esc2(d.advice || "")}</p></div></div></div>
<div class="pc-border" style="background-image:url('${esc2(img("border"))}')"></div>
</div>`;
}
/** PDF_PORUTHAM_CSS-இல் படப் பாதைகளை origin-உடன் நிரப்பு */
export function poruthamCss(origin = "") {
  return PDF_PORUTHAM_CSS.replace("PBG", `${origin}/pdf/porutham/bg.webp`).replace("PBANNER", `${origin}/pdf/porutham/banner.webp`).replace(/PBORDER/g, `${origin}/pdf/porutham/border.webp`);
}
/** கடைசிப் பகுதிக்குப் பின் அலங்கார எல்லை (முகப்பின் அதே பட்டை) */
export const poruthamEndBorder = () => `<div class="end-border"></div>`;

/**
 * அறிக்கை HTML கூடு — எல்லா PDF-க்கும் ஒன்றே: theme தலைப்புப் பட்டை + "கொடுத்த விவரம்" பெட்டி + நிறப் பகுதிகள்.
 * opts: { title, name, sub, bodyHtml, theme (PDF_THEMES key or {g,tint,line}), givenHtml, logoUrl, ayanamsaName, generatedOn, footNote,
 *         pro (ஹை ப்ரொஃபஷனல் தோற்றம்), heroUrl (தலைப்புக்குக் கீழ் 260px படம் — pdfArtUrl), wm (pro-இல் "சரவண பவ" காட்ட) }
 */
export function pdfShellHtml(opts) {
  const th = (typeof opts.theme === "object" && opts.theme) || PDF_THEMES[opts.theme] || PDF_THEMES.full;
  const vars = `--g1:${th.g[0]};--g2:${th.g[1]};--g3:${th.g[2]};--tint:${th.tint};--line:${th.line}`;
  return `<!DOCTYPE html><html lang="ta"><head><meta charset="UTF-8"/><title>${esc2(opts.name)} — ${esc2(opts.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Serif+Tamil:wght@600;700&display=swap" rel="stylesheet"/>
<style>${PDF_BASE_CSS}${PDF_DOC_CSS}${PDF_THEME_CSS}${PDF_PAGE_CSS}${opts.pro ? PDF_PRO_CSS : ""}${opts.extraCss || ""}</style></head><body>${PDF_DECOR}${opts.coverHtml || ""}<div class="page${opts.wm ? " wm-on" : ""}" style="${vars}">
<div class="hdr">${opts.logoUrl ? `<img src="${esc2(opts.logoUrl)}" alt=""/>` : ""}<div class="ttl"><h1>${esc2(opts.title)}</h1><div class="nm">${esc2(opts.name)}</div><div class="sub">${esc2(opts.sub || "ஜோதிட நிபுணர் · தமிழ் நண்பன் அஸ்ட்ரோ")}</div></div>${opts.pro ? `<div class="meta">உருவாக்கம்<b>${esc2(opts.generatedOn || "")}</b>அயனாம்சம்<b>${esc2(opts.ayanamsaName || "லாஹிரி")}</b></div>` : ""}</div>
<div class="body">${opts.heroUrl ? `<div class="hero"><img src="${esc2(opts.heroUrl)}" alt=""/></div>` : ""}${opts.givenHtml || ""}${colorizeSections(opts.bodyHtml || "")}</div>
<div class="ftr">${opts.pro ? `<span>ஜோதிட நிபுணர் · தமிழ் நண்பன் அஸ்ட்ரோ${opts.footNote ? `<br>${esc2(opts.footNote)}` : ""}</span><span>${esc2(opts.ayanamsaName || "லாஹிரி")} அயனாம்சம் · ${esc2(opts.generatedOn || "")}<br>www.sathyaastro.com</span>` : `ஜோதிட நிபுணர் · தமிழ் நண்பன் அஸ்ட்ரோ · www.sathyaastro.com<br>${esc2(opts.ayanamsaName || "லாஹிரி")} அயனாம்சம் • உருவாக்கம்: ${esc2(opts.generatedOn || "")}${opts.footNote ? `<br>${esc2(opts.footNote)}` : ""}`}</div>
</div><button class="btn no-print" onclick="window.print()">PDF சேமி / அச்சிடு</button></body></html>`.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{211E}]/gu, "");
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// அதிகாரத் தலைப்பில் வலது பக்கம் சிறு படம் (56px): பிறப்பு/கோசாரம் → ஆண்டு (சூரிய-சந்திர-நாட்காட்டி), சக்கரம் → லக்ன ராசிச் சின்னம்,
// லக்னம் → சந்திர ராசிச் சின்னம், யோகம்/தசை/சிறப்பு → ஆலோசனை ஓடுகளின் படங்கள் (public/needs/), பரிகாரம் → ஆன்மீகம். மற்றவை படம் இல்லை.
function chapterIcon(ch, doc, origin = "") {
  const m = doc.meta || {};
  switch (ch.key) {
    case "birth": case "transit": return pdfArtUrl("yearly", origin);
    case "charts": return rasiArtUrl(m.lagna, origin);
    case "lagna": return rasiArtUrl(m.moonRashi, origin) || rasiArtUrl(m.lagna, origin);
    case "yogas": return `${origin}/needs/yogas.webp`;
    case "dasha": return `${origin}/needs/advanced.webp`;
    case "special": return `${origin}/needs/doshas.webp`;
    case "remedy": return pdfArtUrl("spirituality", origin);
    case "life": return `${origin}/needs/fullreading.webp`;
    case "psych": return pdfArtUrl("self", origin);
    default: return "";
  }
}
/**
 * ஆவணம் → முழு HTML (அச்சுக்கு). opts: { chartSVG(block) → svg string, logoUrl, ayanamsaName, generatedOn, origin (படங்களுக்கு location.origin),
 *   pro (இயல்பு true — 2026-12-03 முதல் எல்லா PDF-உம் ஹை ப்ரொஃபஷனல் தோற்றம்) }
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
  const origin = opts.origin || "";
  // section.art: "<area key>" → பிரிவுப் படம் வலது பக்கம் (150px); "graha:<கிரகம்>" → தலைப்பில் கிரகச் சின்னம் (40px)
  const artOf = (s) => {
    if (!s.art) return { head: "", body: "" };
    if (s.art.startsWith("graha:")) { const u = grahaArtUrl(s.art.slice(6), origin); return { head: u ? `<img class="p-ico" src="${esc(u)}" alt=""/>` : "", body: "" }; }
    const u = pdfArtUrl(s.art, origin); return { head: "", body: u ? `<img class="sec-art" src="${esc(u)}" alt=""/>` : "" };
  };
  const section = (s) => { const a = artOf(s); return `<div class="sec"><div class="sec-hd"><span>${esc(s.title || "")}</span>${a.head}</div><div class="sec-in">${a.body}${(s.blocks || []).map(block).join("")}</div></div>`; };
  const sectionNoTitle = (s) => `<div style="margin-bottom:14px">${(s.blocks || []).map(block).join("")}</div>`;
  // அதிகாரத் தலைப்பு = palette நிறம் (சுழற்சி); அதன் பகுதிகளும் அதே நிறக் குடும்பம்
  const chapters = (doc.chapters || []).map((ch, i) => {
    const [acc, tint] = SEC_PALETTE[i % SEC_PALETTE.length];
    const inner = (ch.sections || []).map((s) => (s.title ? section(s) : sectionNoTitle(s))).join("").replace(/<div class="sec">/g, `<div class="sec" style="--acc:${acc};--tint:${tint}">`);
    const icon = chapterIcon(ch, doc, origin);
    return `<div class="ch" style="--acc:${acc};--tint:${tint}"><div class="ch-hd" style="background:linear-gradient(135deg,${acc},${acc}cc)"><div class="ch-n">${String(i + 1).padStart(2, "0")}</div><div class="ch-t">${esc(ch.title)}<small>${esc(doc.name)} · ${esc(doc.title)}</small></div>${icon ? `<img src="${esc(icon)}" alt=""/>` : ""}</div>${ch.lead ? `<div class="lead" style="background:${tint};border-color:${acc}55">${esc(ch.lead)}</div>` : ""}${inner}</div>`;
  }).join("");
  const toc = `<div class="sec"><div class="sec-hd"><span>பொருளடக்கம்</span></div><div class="sec-in toc">${(doc.chapters || []).map((ch, i) => `<div><span style="color:${SEC_PALETTE[i % SEC_PALETTE.length][0]};font-weight:700">${i + 1}.</span> ${esc(ch.title)}</div>`).join("")}</div></div>`;
  const m = doc.meta || {};
  const given = m.given || { name: doc.name, dob: m.dob, tob: m.time, ampm: "", pob: m.pob };
  const givenHtml = givenBoxHtml(given, [["லக்னம்", m.lagna], ["ராசி", m.moonRashi], ["நட்சத்திரம்", `${m.nakshatra} ${m.pada}ஆம் பாதம்`], ["அயனாம்சம்", opts.ayanamsaName || "லாஹிரி"]], { icons: rasiIcons(m.lagna, m.moonRashi, origin) });
  const hero = pdfArtUrl("full", origin);
  // முகப்பு: படம் + தலைப்பு + பெயர் மட்டும் — சின்னம் தலைப்புப் பட்டையில் மட்டுமே (உரிமையாளர் 2026-12-03: இரட்டிப்பு வேண்டாம்)
  const cover = `<div class="cover">${hero ? `<div class="hero"><img src="${esc(hero)}" alt=""/></div>` : ""}<div class="big">${esc(doc.title)}</div><div class="who">${esc(doc.name)}</div><div class="tag">${(doc.chapters || []).length} அதிகாரங்கள் · ${esc(m.lagna || "")} லக்னம் · ${esc(m.moonRashi || "")} ராசி · ${esc(m.nakshatra || "")}</div></div>`;
  return pdfShellHtml({ title: doc.title, name: doc.name, bodyHtml: cover + givenHtml + toc + chapters, theme: opts.theme || "full", logoUrl: opts.logoUrl, ayanamsaName: opts.ayanamsaName, generatedOn: opts.generatedOn || doc.generated || "", pro: opts.pro !== false, wm: true });
}
