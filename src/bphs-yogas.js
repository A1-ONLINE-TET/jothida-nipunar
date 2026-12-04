// ═══════════════════════════════════════════════════════════════════
// பராசர ஹோரை அத். 36 "மற்ற யோகங்கள்" + அத். 37.6 (Santhanam, Ranjan; archive.org BPHSEnglish OCR — scratchpad bphs-yogas/notes.md)
// 2026-12-02. pure — server-only (engine.js இறக்குமதி). ஒவ்வொரு விதிக்கும் verse எண் comment-இல்.
// "பலமான அதிபதி" (செயலியின் வரையறை; நூல் ஷட்பலம் கூறும்): ஆட்சி/உச்சம்/மூலத்திரிகோணம், அல்லது கேந்திர/திரிகோணத்தில் இருந்து நீசம்/அஸ்தங்கம் இல்லாமல்.
// சுபர் = குரு, சுக்கிரன், புதன், சந்திரன் (36-இன் குறிப்பு: வளர்பிறைச் சந்திரன் சுபர்; இங்கே சந்திரன் எப்போதும் — பக்ஷம் இல்லாமல் placements மட்டும்). சூரியன் தவிர்ப்பு.
// விடப்பட்டவை (வரையறை தெளிவில்லை — notes.md): மிருதங்கம் (36.17 "மற்றவை"), லக்னாதி 4-ஆம் வீட்டுக் கிளை; பர்வதம் Santhanam பாடம் (7 & 8).
// ═══════════════════════════════════════════════════════════════════
const BEN = new Set(["குரு", "சுக்கிரன்", "புதன்", "சந்திரன்"]);
const MAL = new Set(["சூரியன்", "செவ்வாய்", "சனி", "ராகு", "கேது"]);
const KEN = [1, 4, 7, 10], TRI = [1, 5, 9];
const Y = (name, san, desc, type = "yoga") => ({ name, nameEn: san, group: "பராசர · மற்ற யோகங்கள்", type, desc });

/**
 * @param placements engine placements ({ta, rashiIdx, house, degExact, isCombust})
 * @param lagnaIdx  லக்ன ராசி
 * @param t         { RASHI_LORD_NAME, OWN_RASHI, EXALT_RASHI, DEBIL_RASHI, isMoolaTrikona(name, rashiIdx, deg), friendsOf(name) → [names], navamsaIdxOf(name) → 0..11 | null, aspects(fromP, toP) → bool }
 */
export function detectBphsOtherYogas(placements, lagnaIdx, t) {
  const P = (n) => placements.find((p) => p.ta === n) || null;
  const out = [];
  if (lagnaIdx == null || !P("சந்திரன்")) return out;
  const houseOf = (p) => ((p.rashiIdx - lagnaIdx + 12) % 12) + 1;
  const inHouse = (h) => placements.filter((p) => houseOf(p) === h);
  const benIn = (h) => inHouse(h).filter((p) => BEN.has(p.ta));
  const malIn = (h) => inHouse(h).filter((p) => MAL.has(p.ta));
  const lordOf = (h) => t.RASHI_LORD_NAME[(lagnaIdx + h - 1) % 12];
  const lordP = (h) => P(lordOf(h));
  const dignified = (p) => !!p && (p.rashiIdx === t.EXALT_RASHI[p.ta] || (t.OWN_RASHI[p.ta] || []).includes(p.rashiIdx) || t.isMoolaTrikona(p.ta, p.rashiIdx, p.degExact));
  const weak = (p) => !p || p.rashiIdx === t.DEBIL_RASHI[p.ta] || !!p.isCombust;
  const strong = (p) => !!p && !weak(p) && (dignified(p) || [...KEN, ...TRI].includes(houseOf(p)));
  const mutualKendra = (a, b) => !!a && !!b && KEN.includes(((b.rashiIdx - a.rashiIdx + 12) % 12) + 1);
  const together = (a, b) => !!a && !!b && a.rashiIdx === b.rashiIdx;
  const friendlySign = (p) => { const lord = t.RASHI_LORD_NAME[p.rashiIdx]; return lord === p.ta || (t.friendsOf(p.ta) || []).includes(lord); };
  const exchange = (a, b) => !!a && !!b && t.RASHI_LORD_NAME[a.rashiIdx] === b.ta && t.RASHI_LORD_NAME[b.rashiIdx] === a.ta;
  const L1 = lordP(1);

  // 36.1–2 சுப / அசுப யோகம்
  if (benIn(1).length || (benIn(2).length && benIn(12).length)) out.push(Y("சுப யோகம்", "Subha", "லக்னத்தில் சுபர் அல்லது 2 · 12-இல் சுபர்கள் — பேச்சுத் திறன், கவர்ச்சி, நல்லொழுக்கம்"));
  if ((malIn(1).length && !benIn(1).length) || (malIn(2).length && malIn(12).length && !benIn(2).length && !benIn(12).length)) out.push(Y("அசுப யோகம்", "Asubha", "லக்னத்தில் பாபர் அல்லது 2 · 12-இல் பாபர்கள் — உணர்ச்சி வயம், கவனம் தேவை", "dosha"));

  // 36.7–8 பர்வத யோகம் — கேந்திரங்களில் சுபர்கள்; 7 & 8 காலி அல்லது சுபர் மட்டும் (Santhanam பாடம்)
  if (KEN.some((h) => benIn(h).length) && [7, 8].every((h) => !malIn(h).length))
    out.push(Y("பர்வத யோகம்", "Parvata", "கேந்திரத்தில் சுபர்; 7 · 8-இல் பாபர் இல்லை — செல்வம், பேச்சாற்றல், தானம், புகழ், ஊர்த் தலைமை"));

  // 36.9–10 காஹல யோகம்
  { const L4 = lordP(4), Ju = P("குரு"), L10 = lordP(10);
    if ((mutualKendra(L4, Ju) && strong(L1)) || (dignified(L4) && together(L4, L10)))
      out.push(Y("காஹல யோகம்", "Kahala", "4-ஆம் அதிபதியும் குருவும் பரஸ்பர கேந்திரம் / 4-ஆம் அதிபதி ஆட்சி-உச்சத்தில் 10-ஆம் அதிபதியுடன் — ஊக்கம், துணிவு, தலைமை")); }

  // 36.11–12 சாமர யோகம்
  { const Ju = P("குரு");
    const a = !!L1 && L1.rashiIdx === t.EXALT_RASHI[L1.ta] && KEN.includes(houseOf(L1)) && Ju && t.aspects(Ju, L1);
    const b = [1, 9, 10, 7].some((h) => benIn(h).length >= 2);
    if (a || b) out.push(Y("சாமர யோகம்", "Chamara", "லக்னாதிபதி உச்சத்தில் கேந்திரத்தில் குரு பார்வை / 1·7·9·10-இல் இரு சுபர்கள் — உறுதியான உடல், கல்வி, பேச்சு, கலைத் திறன், மதிப்பு")); }

  // 36.13–14 சங்க யோகம்
  { const L5 = lordP(5), L6 = lordP(6), L10 = lordP(10), L9 = lordP(9);
    const a = mutualKendra(L5, L6) && strong(L1);
    const b = !!L1 && !!L10 && together(L1, L10) && L1.rashiIdx % 3 === 0 && strong(L9);
    if (a || b) out.push(Y("சங்க யோகம்", "Sankha", "5 · 6 அதிபதிகள் பரஸ்பர கேந்திரம் + லக்னாதிபதி பலம் / லக்ன-10 அதிபதிகள் சர ராசியில் + 9-ஆம் அதிபதி பலம் — செல்வம், துணை, குழந்தை, கருணை, நீடித்த நல்வாழ்வு")); }

  // 36.15–16 பேரி யோகம்
  { const L9 = lordP(9), Ve = P("சுக்கிரன்"), Ju = P("குரு");
    const a = [12, 1, 2, 7].every((h) => inHouse(h).length) && strong(L9);
    const b = [Ve, Ju, L1].every((p) => p && KEN.includes(houseOf(p))) && strong(L9);
    if (a || b) out.push(Y("பேரி யோகம்", "Bheri", "12·1·2·7 வீடுகள் நிறைந்து / சுக்கிரன்·குரு·லக்னாதிபதி கேந்திரங்களில் + 9-ஆம் அதிபதி பலம் — செல்வம், குடும்ப நலம், புகழ், நல்லொழுக்கம்")); }

  // 36.18 ஸ்ரீநாத யோகம்
  { const L7 = lordP(7), L10 = lordP(10), L9 = lordP(9);
    if (L7 && houseOf(L7) === 10 && L10 && L10.rashiIdx === t.EXALT_RASHI[L10.ta] && together(L10, L9))
      out.push(Y("ஸ்ரீநாத யோகம்", "Srinatha", "7-ஆம் அதிபதி 10-இல்; 10-ஆம் அதிபதி உச்சத்தில் 9-ஆம் அதிபதியுடன் — உயர்ந்த செல்வாக்கு, செல்வம்")); }

  // 36.19–20 சாரதா யோகம்
  { const L10 = lordP(10), Me = P("புதன்"), Su = P("சூரியன்"), Ju = P("குரு"), Mo = P("சந்திரன்"), Ma = P("செவ்வாய்");
    const a = L10 && houseOf(L10) === 5 && Me && KEN.includes(houseOf(Me)) && Su && Su.rashiIdx === 4 && !weak(Su);
    const fromMoon = (p) => ((p.rashiIdx - Mo.rashiIdx + 12) % 12) + 1;
    const b = [Ju, Me].some((p) => p && [5, 9].includes(fromMoon(p))) && Ma && houseOf(Ma) === 11;
    if (a || b) out.push(Y("சாரதா யோகம்", "Sarada", "10-ஆம் அதிபதி 5-இல் + புதன் கேந்திரம் + சூரியன் சிம்மத்தில் / சந்திரனிலிருந்து திரிகோணத்தில் குரு·புதன் + செவ்வாய் 11-இல் — கல்வி, செல்வம், குடும்ப நலம், மதிப்பு")); }

  // 36.21–22 மத்ஸ்ய யோகம் (Santhanam: 9 · லக்னத்தில் சுபர்; 5-இல் சுபர்+பாபர்; 4 · 8-இல் பாபர்)
  if (benIn(9).length && benIn(1).length && benIn(5).length && malIn(5).length && malIn(4).length && malIn(8).length)
    out.push(Y("மத்ஸ்ய யோகம்", "Matsya", "9 · லக்னத்தில் சுபர், 5-இல் கலப்பு, 4 · 8-இல் பாபர் — ஜோதிட அறிவு, கருணை, புகழ், பலம்"));

  // 36.23–24 கூர்ம யோகம்
  { const okBen = [5, 6, 7].every((h) => benIn(h).some((p) => dignified(p) || friendlySign(p)));
    const okMal = [3, 11, 1].every((h) => malIn(h).some((p) => dignified(p)));
    if (okBen && okMal) out.push(Y("கூர்ம யோகம்", "Kurma", "5·6·7-இல் சுபர்கள் நட்பு/ஆட்சி/உச்சத்தில், 3·11·1-இல் பாபர்கள் ஆட்சி/உச்சத்தில் — துணிவு, புகழ், உதவும் குணம், தலைமை")); }

  // 36.25–26 கட்க யோகம்
  { const L2 = lordP(2), L9 = lordP(9);
    if (exchange(L2, L9) && L1 && [...KEN, ...TRI].includes(houseOf(L1)))
      out.push(Y("கட்க யோகம்", "Khadga", "2 · 9 அதிபதிகள் பரிவர்த்தனை + லக்னாதிபதி கேந்திர/திரிகோணத்தில் — செல்வம், அதிர்ஷ்டம், சாஸ்திர அறிவு, திறமை")); }

  // 36.29–30 குசும யோகம்
  { const Ve = P("சுக்கிரன்"), Mo = P("சந்திரன்"), Sa = P("சனி");
    const fixedLagna = lagnaIdx % 3 === 1;
    const moonTri = Mo && [5, 9].includes(houseOf(Mo)) && inHouse(houseOf(Mo)).some((p) => p.ta !== "சந்திரன்" && BEN.has(p.ta));
    if (fixedLagna && Ve && KEN.includes(houseOf(Ve)) && moonTri && Sa && houseOf(Sa) === 10)
      out.push(Y("குசும யோகம்", "Kusuma", "ஸ்திர லக்னம், சுக்கிரன் கேந்திரம், சந்திரன் திரிகோணத்தில் சுபருடன், சனி 10-இல் — தானம், சுகம், குலத் தலைமை")); }

  // 36.31–32 கலாநிதி யோகம்
  { const Ju = P("குரு"), Me = P("புதன்"), Ve = P("சுக்கிரன்");
    if (Ju && [2, 5].includes(houseOf(Ju)) && Me && Ve && (t.aspects(Me, Ju) || together(Me, Ju)) && (t.aspects(Ve, Ju) || together(Ve, Ju)))
      out.push(Y("கலாநிதி யோகம்", "Kalanidhi", "குரு 2 அல்லது 5-இல் புதன்·சுக்கிரன் பார்வை/சேர்க்கையுடன் — நல்லொழுக்கம், மதிப்பு, நோயின்மை, செல்வம், கல்வி")); }

  // 36.33–34 கல்பத்ரும (பாரிஜாத) யோகம் — லக்னாதிபதி → அதன் ஸ்தானாதிபதி → அதன் ஸ்தானாதிபதி → நவாம்ச ஸ்தானாதிபதி: நான்கும் கேந்திர/திரிகோணம் அல்லது உச்சம்
  if (L1 && typeof t.navamsaIdxOf === "function") {
    const a = L1, b = P(t.RASHI_LORD_NAME[a.rashiIdx]), c = b && P(t.RASHI_LORD_NAME[b.rashiIdx]);
    const nav = c ? t.navamsaIdxOf(c.ta) : null, d = nav != null ? P(t.RASHI_LORD_NAME[nav]) : null;
    const good = (p) => !!p && ([...KEN, ...TRI].includes(houseOf(p)) || p.rashiIdx === t.EXALT_RASHI[p.ta]);
    if ([a, b, c, d].every(good)) out.push(Y("கல்பத்ரும யோகம்", "Kalpadruma", "லக்னாதிபதி, அதன் ஸ்தானாதிபதிகள், நவாம்ச ஸ்தானாதிபதி — நான்கும் கேந்திர/திரிகோணம் அல்லது உச்சம் — எல்லா வகைச் செல்வம், கருணை, பலம்"));
  }

  // 36.35–36 திரிமூர்த்தி யோகங்கள் — ஹரி (2-ஆம் அதிபதி ராசியிலிருந்து 2·12·8-இல் சுபர்), ஹர (7-ஆம் அதிபதியிலிருந்து 4·9·8), பிரம்ம (லக்னாதிபதியிலிருந்து 4·10·11)
  { const from = (ref, h) => ref ? placements.filter((p) => BEN.has(p.ta) && p.ta !== "சூரியன்" && ((p.rashiIdx - ref.rashiIdx + 12) % 12) + 1 === h) : [];
    const L2 = lordP(2), L7 = lordP(7);
    if (L2 && [2, 12, 8].every((h) => from(L2, h).length)) out.push(Y("ஹரி யோகம்", "Hari", "2-ஆம் அதிபதியின் ராசியிலிருந்து 2·12·8-இல் சுபர்கள் — மகிழ்ச்சி, கல்வி, செல்வம், குழந்தை"));
    if (L7 && [4, 9, 8].every((h) => from(L7, h).length)) out.push(Y("ஹர யோகம்", "Hara", "7-ஆம் அதிபதியின் ராசியிலிருந்து 4·9·8-இல் சுபர்கள் — மகிழ்ச்சி, கல்வி, செல்வம்"));
    if (L1 && [4, 10, 11].every((h) => from(L1, h).length)) out.push(Y("பிரம்ம யோகம்", "Brahma", "லக்னாதிபதியின் ராசியிலிருந்து 4·10·11-இல் சுபர்கள் — மகிழ்ச்சி, கல்வி, செல்வம், குழந்தை")); }

  // 36.37 லக்னாதி யோகம் (Santhanam பாடம்): 7 · 8-இல் சுபர்கள், பாபர் சேர்க்கை/பார்வை இல்லாமல்
  { const b7 = benIn(7), b8 = benIn(8);
    const clean = (h) => !malIn(h).length && !inHouse(h).some((p) => placements.some((m) => MAL.has(m.ta) && t.aspects(m, p)));
    if (b7.length && b8.length && clean(7) && clean(8)) out.push(Y("லக்னாதி யோகம்", "Lagnadhi", "7 · 8-இல் சுபர்கள், பாபர் தொடர்பு இல்லாமல் — சாஸ்திர அறிவு, மகிழ்ச்சி, மேன்மை")); }

  // 37.6 சந்திர தன யோகம் — சந்திரனிலிருந்து உபசயங்களில் (3·6·10·11) குரு/புதன்/சுக்கிரன்: மூன்றும் = மிகுந்த செல்வம், இரண்டு = நடுத்தரம்
  { const Mo = P("சந்திரன்");
    const n = ["குரு", "புதன்", "சுக்கிரன்"].filter((nm) => { const p = P(nm); return p && [3, 6, 10, 11].includes(((p.rashiIdx - Mo.rashiIdx + 12) % 12) + 1); }).length;
    if (n >= 2) out.push(Y("சந்திர தன யோகம்", "Chandra Dhana", n === 3 ? "சந்திரனிலிருந்து உபசயங்களில் குரு·புதன்·சுக்கிரன் மூவரும் — மிகுந்த செல்வம்" : "சந்திரனிலிருந்து உபசயங்களில் இரு சுபர்கள் — நடுத்தரச் செல்வம்")); }

  return out;
}
