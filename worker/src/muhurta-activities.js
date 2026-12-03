// ═══════════════════════════════════════════════════════════════════
// நிகழ்வு வாரியான நல்ல நாள் — திருமணம் · கிரகப்பிரவேசம் · வாகனம் · பயணம் · தொழில் தொடக்கம் · நகை · பெயர் சூட்டல் (2026-12-02; naming 2026-12-03)
// ஆதாரம் (இரு நூலும் archive.org-இல் முழுவதும் படிக்கப்பட்டவை; scratchpad muhurta-rules/notes.md):
//   [R] B.V. Raman, "Muhurtha or Electional Astrology" (in.ernet.dli.2015.128092) — திருமணம் p.101–102, வீடு p.127–136, வாகனம் p.26/105, பயணம் p.156–157, தொழில் p.25/112
//   [K] Kalaprakasika (N.P. Subramania Iyer, 1982; தஞ்சை/தமிழ் மரபு) — திருமணம் p.79, வீடு p.120–131, வாகனம் p.118/135, பயணம் p.140–148, நகை p.109–117, திதி p.183–184
// இரு நூலும் ஒத்த விதிகள் = "நல்லது/தவிர்க்க"; ஒன்றில் மட்டும் உள்ளவை = "நடுத்தரம்". புதிய விதி இல்லை. server-only.
// நட்சத்திர எண் 0 = அசுவினி … 26 = ரேவதி; திதி 1..30 (16..30 = தேய்பிறை); கிழமை 0 = ஞாயிறு.
// ═══════════════════════════════════════════════════════════════════
export const ACTIVITIES = ["marriage", "house", "vehicle", "travel", "business", "gold", "naming"];
const LABEL = { marriage: "திருமணம்", house: "கிரகப்பிரவேசம்", vehicle: "வாகனம் வாங்க", travel: "பயணம்", business: "தொழில் தொடக்கம்", gold: "நகை வாங்க", naming: "பெயர் சூட்டல்" };

const RIKTA = (t) => [4, 9, 14].includes(((t - 1) % 15) + 1);          // ரிக்த திதி — எல்லாவற்றுக்கும் தவிர்ப்பு [R][K]
const AMAVASAI = (t) => t === 30, POURNAMI = (t) => t === 15;
const GOOD_TITHI = (t) => [2, 3, 5, 7, 10, 11, 13].includes(((t - 1) % 15) + 1); // [R][K] பொது சுப திதிகள்

const RULES = {
  marriage: { // [R] p.102 = [K] p.79 — ஒரே பட்டியல்
    good: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], avoid: [], // பூசம் திருமணத்துக்கு அல்ல [R] மட்டும் → நடுத்தரம்
    days: { good: [1, 3, 4, 5], bad: [2], mid: [0, 6] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) || t >= 26 ? "bad" : GOOD_TITHI(t) ? "good" : "mid", // தேய்பிறை ஏகாதசி முதல் அமாவாசை வரை தவிர்ப்பு [R]
    month: { bad: [3], mid: [5, 8] }, // ஆடி (சூரியன் கடகத்தில்) [R] p.101 + தமிழ் மரபு; புரட்டாசி/மார்கழி தமிழ் வழக்கு மட்டும் → நடுத்தரம்
  },
  house: { // கிரகப்பிரவேசம் [R] p.135–136, [K] p.131
    good: [3, 4, 11, 16, 20, 25, 26], mid: [6, 7, 12, 13, 21, 23], avoid: [],
    days: { good: [1, 3, 4, 5], bad: [2], mid: [0, 6] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) ? "bad" : (t === 16 || (t <= 15 && GOOD_TITHI(t))) ? "good" : "mid", // தேய்பிறைப் பிரதமை + வளர்பிறை 2,3,5,7,10,11,13
    panchakaBad: true, // நட்சத்திர பஞ்சகம் — வீட்டு வேலை தவிர்ப்பு [R] p.26
  },
  vehicle: { // [R] p.26 (சர நட்சத்திரங்கள்) + [K] p.118/135 ஒத்தவை
    good: [0, 3, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26], avoid: [1, 2, 5, 8, 9, 17, 18],
    days: { good: [3, 4, 5], bad: [2, 6], mid: [0, 1] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) ? "bad" : GOOD_TITHI(t) ? "good" : "mid",
  },
  travel: { // [R] p.156, [K] p.140 ஒத்தவை
    good: [0, 4, 7, 12, 16, 21, 22, 26], mid: [6, 18], avoid: [1, 2, 5, 8, 15, 10, 24],
    days: { good: [3, 4, 5], bad: [2], mid: [0, 1, 6] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) || POURNAMI(t) ? "bad" : GOOD_TITHI(t) ? "good" : "mid",
    chandrashtamaBad: true,
  },
  business: { // [R] p.25/112 + [K] p.113 ஒத்தவை
    good: [0, 3, 4, 6, 7, 11, 12, 20, 25, 26], mid: [13, 14, 16, 21, 22], avoid: [],
    days: { good: [1, 3, 4, 5], bad: [2], mid: [0, 6] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) || [6, 8, 12].includes(((t - 1) % 15) + 1) ? "bad" : GOOD_TITHI(t) ? "good" : "mid", // [K] பக்ஷச்சித்திரம் 4,6,8,9,12,14
  },
  naming: { // நாமகரணம் — [R] p.44–45 (Namakarana): சர/மிருது/லகு/த்ருவ நட்சத்திரங்கள்; திங்கள்/புதன்/வியாழன்/வெள்ளி நல்லது; ஞாயிறு நடுத்தரம்; செவ்வாய்/சனி தவிர்ப்பு (2026-12-03)
    good: [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26], avoid: [],
    days: { good: [1, 3, 4, 5], bad: [2, 6], mid: [0] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) ? "bad" : GOOD_TITHI(t) ? "good" : "mid",
  },
  gold: { // [K] p.117 + [R] p.25/105 ஒத்தவை
    good: [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 25, 26], avoid: [],
    days: { good: [1, 3, 4, 5], bad: [2], mid: [0, 6] },
    tithi: (t) => RIKTA(t) || AMAVASAI(t) ? "bad" : [5, 10, 11].includes(((t - 1) % 15) + 1) ? "good" : GOOD_TITHI(t) ? "good" : "mid",
  },
};

const WEEKDAY = ["ஞாயிற்றுக்கிழமை", "திங்கட்கிழமை", "செவ்வாய்க்கிழமை", "புதன்கிழமை", "வியாழக்கிழமை", "வெள்ளிக்கிழமை", "சனிக்கிழமை"];

/**
 * ஒரு நாளின் பொருத்தம் ஒவ்வொரு நிகழ்வுக்கும்.
 * @param {object} d  { nakIdx, nakshatra, tithiIdx(1..30), tithiName, weekday(0..6), karanam, tamilMonthIdx|null, panchaka(bool), chandrashtama(bool), taraMood("good"|"bad"|null) }
 * @returns {{[k:string]: {label, verdict:"good"|"mid"|"bad", why:string[]}}}
 */
export function activityFit(d) {
  const out = {};
  const vishti = d.karanam === "விஷ்டி"; // பத்ரை கரணம் — எல்லா சுப காரியங்களுக்கும் தவிர்ப்பு [R] p.29, [K] p.183
  for (const k of ACTIVITIES) {
    const r = RULES[k];
    const why = [];
    let v = "good";
    const down = (to, reason) => { if (to === "bad") v = "bad"; else if (v === "good") v = "mid"; if (reason) why.push(reason); };
    // நட்சத்திரம்
    if (r.avoid && r.avoid.includes(d.nakIdx)) down("bad", `${d.nakshatra} தவிர்க்க வேண்டிய நட்சத்திரம்`);
    else if (r.good.includes(d.nakIdx)) why.push(`${d.nakshatra} நல்ல நட்சத்திரம்`);
    else if (r.mid && r.mid.includes(d.nakIdx)) down("mid", `${d.nakshatra} நடுத்தர நட்சத்திரம்`);
    else down("mid", `${d.nakshatra} இதற்குரிய நட்சத்திரம் அல்ல`);
    // திதி
    const tv = r.tithi(d.tithiIdx);
    if (tv === "bad") down("bad", `${d.tithiName} திதி தவிர்ப்பு`);
    else if (tv === "good") why.push(`${d.tithiName} நல்ல திதி`);
    else down("mid", `${d.tithiName} நடுத்தர திதி`);
    // கிழமை
    if (r.days.bad.includes(d.weekday)) down("bad", `${WEEKDAY[d.weekday]} தவிர்ப்பு`);
    else if (r.days.good.includes(d.weekday)) why.push(`${WEEKDAY[d.weekday]} நல்லது`);
    else why.push(`${WEEKDAY[d.weekday]} நடுத்தரம்`); // நடுத்தரக் கிழமை தீர்ப்பைக் குறைக்காது — நட்சத்திரம் + திதி முதன்மை [R] p.17
    // பொதுத் தவிர்ப்புகள்
    if (vishti) down("bad", "விஷ்டி (பத்ரை) கரணம்");
    if (r.panchakaBad && d.panchaka) down("bad", "பஞ்சகம்");
    if (r.chandrashtamaBad && d.chandrashtama) down("bad", "உங்களுக்குச் சந்திராஷ்டமம்");
    else if (d.chandrashtama) down("mid", "உங்களுக்குச் சந்திராஷ்டமம்");
    if (d.taraMood === "bad") down("mid", "உங்கள் தாரா பலம் குறைவு");
    if (r.month && d.tamilMonthIdx != null) {
      if (r.month.bad.includes(d.tamilMonthIdx)) down("bad", "இந்தத் தமிழ் மாதம் தவிர்ப்பு");
      else if (r.month.mid && r.month.mid.includes(d.tamilMonthIdx)) down("mid", "இந்தத் தமிழ் மாதம் வழக்கத்தில் தவிர்ப்பு");
    }
    out[k] = { label: LABEL[k], verdict: v, why: why.slice(0, 4) };
  }
  return out;
}
export const ACTIVITY_LABELS = LABEL;
