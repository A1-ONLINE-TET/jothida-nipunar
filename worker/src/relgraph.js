// ═══════════════════════════════════════════════════════════════════
// கிரக உறவு வரைபடம் (PLANETARY RELATIONSHIP GRAPH) — 2026-12-01
// A structured graph over one chart: nodes = planets, houses (whole-sign), occupied nakshatras,
// the running dasha/bhukti, slow transiting planets; edges = lordship, occupancy, graha drishti
// (planet→planet and planet→house, BPHS whole-sign rules via the engine), conjunction, sign
// exchange (parivartana), nakshatra lord, dispositor, dasha→planet, transit→house/planet.
// Pure data for the report/integration engines and the "ஆழம்" page — no prose, no new rules:
// every edge is read off values the engine already computes. Server-only.
// ═══════════════════════════════════════════════════════════════════
import { RASHIS, RASHI_LORD_NAME, NAKSHATRAS, NAK_DASHA_MAP, DASHA_LORDS, CLASSICAL_7, calcGrahaDrishti } from "../../src/engine.js";

const DRISHTI = { default: [7], "செவ்வாய்": [4, 7, 8], "குரு": [5, 7, 9], "சனி": [3, 7, 10] }; // = engine DRISHTI_RULES
const SLOW = ["குரு", "சனி", "ராகு", "கேது"];
const houseOf = (rashiIdx, lagna) => ((rashiIdx - lagna + 12) % 12) + 1;

export function buildRelationshipGraph(h, R = {}, ctx = {}) {
  const placements = Array.isArray(h.placements) ? h.placements : [];
  const lagna = h.lagna;
  const gochara = Array.isArray(ctx.gochara) ? ctx.gochara : [];
  const fnat = R.functionalNature || {};
  const unified = Array.isArray(R.unifiedStrength) ? R.unifiedStrength : [];
  const dd = R.dashaData || { dashas: [] };
  const md = (dd.dashas || []).find((x) => x.isCurrent) || null;
  const ad = md ? (md.antardashas || []).find((x) => x.isCurrent) || null : null;
  const pOf = (ta) => placements.find((p) => p.ta === ta) || null;

  const nodes = [], edges = [];
  const nodeIds = new Set();
  const addNode = (n) => { if (!nodeIds.has(n.id)) { nodeIds.add(n.id); nodes.push(n); } };
  const addEdge = (from, to, type, extra = {}) => { edges.push({ from, to, type, ...extra }); };

  // ── nodes: houses ──
  for (let hn = 1; hn <= 12; hn++) {
    const rIdx = (lagna + hn - 1) % 12;
    addNode({ id: `h:${hn}`, kind: "house", house: hn, rashi: RASHIS[rIdx], rashiIdx: rIdx, lord: RASHI_LORD_NAME[rIdx],
      occupants: placements.filter((p) => p.rashiIdx === rIdx).map((p) => p.ta) });
  }
  // ── nodes: planets ──
  for (const p of placements) {
    const u = unified.find((x) => x.ta === p.ta) || null;
    addNode({ id: `p:${p.ta}`, kind: "planet", ta: p.ta, rashi: p.rashi, rashiIdx: p.rashiIdx, house: houseOf(p.rashiIdx, lagna),
      nakshatra: p.nakshatraTa, pada: p.pada, motion: p.motion || (p.isRetrograde ? "வக்ரம்" : "நேர்"), combust: !!p.isCombust,
      nature: fnat[p.ta] && fnat[p.ta].nature ? fnat[p.ta].nature : null,
      strength: u && typeof u.composite === "number" ? Math.round(u.composite) : null, tier: u ? u.tier || null : null });
    if (p.nakIdx >= 0) addNode({ id: `n:${p.nakIdx}`, kind: "nakshatra", nakIdx: p.nakIdx, name: NAKSHATRAS[p.nakIdx], lord: DASHA_LORDS[NAK_DASHA_MAP[p.nakIdx]].name });
  }
  // ── nodes: dasha ──
  if (md) addNode({ id: "d:md", kind: "dasha", level: "மகா தசை", name: md.name, endDate: md.endDate || null });
  if (ad) addNode({ id: "d:ad", kind: "dasha", level: "புக்தி", name: ad.name, endDate: ad.endDate || null });
  // ── nodes: slow transits ──
  for (const g of gochara) {
    if (!SLOW.includes(g.ta)) continue;
    const rIdx = RASHIS.indexOf(g.rashi);
    addNode({ id: `t:${g.ta}`, kind: "transit", ta: g.ta, rashi: g.rashi, rashiIdx: rIdx, houseFromMoon: g.houseFromMoon,
      houseFromLagna: rIdx >= 0 ? houseOf(rIdx, lagna) : null, effect: g.effect || "neutral" });
  }

  // ── edges ──
  for (let hn = 1; hn <= 12; hn++) addEdge(`p:${RASHI_LORD_NAME[(lagna + hn - 1) % 12]}`, `h:${hn}`, "ஆதிபத்யம்", { house: hn });
  for (const p of placements) {
    addEdge(`p:${p.ta}`, `h:${houseOf(p.rashiIdx, lagna)}`, "இருப்பு", { house: houseOf(p.rashiIdx, lagna) });
    if (p.nakIdx >= 0) {
      addEdge(`p:${p.ta}`, `n:${p.nakIdx}`, "நட்சத்திரம்", { pada: p.pada });
      addEdge(`p:${p.ta}`, `p:${DASHA_LORDS[NAK_DASHA_MAP[p.nakIdx]].name}`, "நட்சத்திர அதிபதி");
    }
    const disp = RASHI_LORD_NAME[p.rashiIdx];
    if (disp !== p.ta) addEdge(`p:${p.ta}`, `p:${disp}`, "ஸ்தான அதிபதி");
  }
  // graha drishti planet→planet (engine rules) and planet→house (same rules, whole-sign)
  const drishti = Array.isArray(R.drishtiData) ? R.drishtiData : calcGrahaDrishti(placements);
  for (const a of drishti) addEdge(`p:${a.from}`, `p:${a.to}`, "பார்வை", { houseOffset: a.houseOffset, special: !!a.isSpecial });
  for (const p of placements) {
    if (!CLASSICAL_7.includes(p.ta)) continue;
    for (const off of DRISHTI[p.ta] || DRISHTI.default) {
      const rIdx = (p.rashiIdx + off - 1) % 12;
      addEdge(`p:${p.ta}`, `h:${houseOf(rIdx, lagna)}`, "வீட்டுப் பார்வை", { houseOffset: off, house: houseOf(rIdx, lagna) });
    }
  }
  // conjunction + parivartana (each unordered pair once)
  for (let i = 0; i < placements.length; i++) for (let j = i + 1; j < placements.length; j++) {
    const a = placements[i], b = placements[j];
    if (a.rashiIdx === b.rashiIdx) addEdge(`p:${a.ta}`, `p:${b.ta}`, "சேர்க்கை", { rashi: a.rashi });
    if (RASHI_LORD_NAME[a.rashiIdx] === b.ta && RASHI_LORD_NAME[b.rashiIdx] === a.ta) addEdge(`p:${a.ta}`, `p:${b.ta}`, "பரிவர்த்தனை");
  }
  if (md) addEdge("d:md", `p:${md.name}`, "தசை");
  if (ad) addEdge("d:ad", `p:${ad.name}`, "புக்தி");
  for (const n of nodes) {
    if (n.kind !== "transit") continue;
    if (n.houseFromLagna) addEdge(n.id, `h:${n.houseFromLagna}`, "கோசாரம்", { effect: n.effect });
    for (const p of placements) if (p.rashiIdx === n.rashiIdx) addEdge(n.id, `p:${p.ta}`, "கோசாரச் சேர்க்கை");
  }

  // ── per-planet summary (structured; the UI composes the sentence in the chosen language) ──
  const planets = placements.map((p) => {
    const id = `p:${p.ta}`;
    const n = nodes.find((x) => x.id === id);
    const lordOf = edges.filter((e) => e.from === id && e.type === "ஆதிபத்யம்").map((e) => e.house);
    const aspectsHouses = edges.filter((e) => e.from === id && e.type === "வீட்டுப் பார்வை").map((e) => e.house);
    const aspectsPlanets = edges.filter((e) => e.from === id && e.type === "பார்வை").map((e) => e.to.slice(2));
    const aspectedBy = edges.filter((e) => e.to === id && e.type === "பார்வை").map((e) => e.from.slice(2));
    const conj = edges.filter((e) => e.type === "சேர்க்கை" && (e.from === id || e.to === id)).map((e) => (e.from === id ? e.to : e.from).slice(2));
    const exchange = edges.filter((e) => e.type === "பரிவர்த்தனை" && (e.from === id || e.to === id)).map((e) => (e.from === id ? e.to : e.from).slice(2));
    const nakLordE = edges.find((e) => e.from === id && e.type === "நட்சத்திர அதிபதி");
    const dispE = edges.find((e) => e.from === id && e.type === "ஸ்தான அதிபதி");
    const transits = edges.filter((e) => e.to === id && e.type === "கோசாரச் சேர்க்கை").map((e) => e.from.slice(2));
    return {
      ta: p.ta, rashi: p.rashi, house: n.house, nakshatra: p.nakshatraTa, pada: p.pada, motion: n.motion, combust: n.combust,
      nature: n.nature, strength: n.strength, lordOf, aspectsHouses, aspectsPlanets, aspectedBy, conj, exchange,
      nakLord: nakLordE ? nakLordE.to.slice(2) : null, dispositor: dispE ? dispE.to.slice(2) : null,
      dasha: md && md.name === p.ta ? "மகா தசை" : ad && ad.name === p.ta ? "புக்தி" : null, transits,
    };
  });
  const houses = nodes.filter((n) => n.kind === "house").map((n) => ({
    house: n.house, rashi: n.rashi, lord: n.lord, lordHouse: pOf(n.lord) ? houseOf(pOf(n.lord).rashiIdx, lagna) : null,
    occupants: n.occupants, aspectedBy: edges.filter((e) => e.to === n.id && e.type === "வீட்டுப் பார்வை").map((e) => e.from.slice(2)),
    transits: edges.filter((e) => e.to === n.id && e.type === "கோசாரம்").map((e) => ({ ta: e.from.slice(2), effect: e.effect })),
  }));

  const counts = {};
  for (const e of edges) counts[e.type] = (counts[e.type] || 0) + 1;
  return { nodes, edges, planets, houses, dasha: { md: md ? md.name : null, ad: ad ? ad.name : null }, counts };
}
