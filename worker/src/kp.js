// ═══════════════════════════════════════════════════════════════════
// கிருஷ்ணமூர்த்தி முறை (KP) — 2026-12-02 (போட்டி ஒப்பீட்டு இடைவெளி 8)
//   • பாவங்கள் = பிளாசிடஸ் cusps (report.houseSystems.placidus: ராசி/நட்சத்திர/துணை அதிபதி ஏற்கனவே)
//   • கிரகங்கள் = ராசி அதிபதி · நட்சத்திர அதிபதி · துணை அதிபதி · பிளாசிடஸ் பாவம்
//   • பாவக் காரகர்கள் (KP Reader VI — நான்கு நிலை): A = பாவத்தில் அமர்ந்தவரின் நட்சத்திரத்தில் உள்ளவர், B = அமர்ந்தவர்,
//     C = பாவாதிபதியின் நட்சத்திரத்தில் உள்ளவர், D = பாவாதிபதி. (ராகு/கேது பிரதிநிதித்துவ விதி இல்லை — அவர்களும் கிரகங்களாக)
//   • ஆளும் கிரகங்கள் (இப்போது, பிறந்த இடத்தில்): லக்ன ராசி/நட்சத்திர அதிபதி, சந்திர ராசி/நட்சத்திர அதிபதி, கிழமை அதிபதி
//   • "வலுவானவை" = காரகர்கள் ∩ ஆளும் கிரகங்கள் (KP வழக்கம்). புதிய ஜோதிட விதி இல்லை; ஆதாரம் KP Reader VI / பொது KP பாடம்.
// server-only; pure.
// ═══════════════════════════════════════════════════════════════════
import { generateHoroscope, civilNow, RASHI_LORD_NAME, getNakshatraLord, calcSunriseSunset } from "../../src/engine.js";
import { subLordOf } from "../../src/precision.js";

const DAY_LORD = ["சூரியன்", "சந்திரன்", "செவ்வாய்", "புதன்", "குரு", "சுக்கிரன்", "சனி"];
const uniq = (xs) => [...new Set(xs.filter(Boolean))];
const nakIdxOf = (L) => Math.floor((((L % 360) + 360) % 360) / (360 / 27)) % 27;
const pad = (n) => String(n).padStart(2, "0");

export function computeKp(h, R, birth) {
  const pl = R && R.houseSystems && R.houseSystems.placidus;
  if (!pl || !Array.isArray(pl.cusps) || pl.cusps.length !== 12) return null;
  const houseOf = (ta) => { const q = pl.planets.find((x) => x.ta === ta); return q ? q.house : null; };
  const planets = h.placements.map((p) => {
    const L = p.fullLongExact ?? p.fullLong;
    return { ta: p.ta, rashi: p.rashi, dms: p.dms || "", nakshatra: p.nakshatraTa || "", signLord: RASHI_LORD_NAME[p.rashiIdx], starLord: getNakshatraLord(p.nakIdx).name, subLord: subLordOf(L), house: houseOf(p.ta) ?? p.house };
  });
  const cusps = pl.cusps.map((c) => ({ house: c.house, rashi: c.rashi, deg: c.deg, signLord: c.lord, starLord: c.nakLord || getNakshatraLord(nakIdxOf(c.deg)).name, subLord: c.subLord || subLordOf(c.deg) }));
  const inStarOf = (names) => planets.filter((p) => names.includes(p.starLord)).map((p) => p.ta);
  const significators = cusps.map((c) => {
    const occupants = planets.filter((p) => p.house === c.house).map((p) => p.ta);
    const A = uniq(inStarOf(occupants)), B = uniq(occupants), C = uniq(inStarOf([c.signLord])), D = [c.signLord];
    return { house: c.house, A, B, C, D, all: uniq([...A, ...B, ...C, ...D]) };
  });
  // ஆளும் கிரகங்கள் — இப்போது, பிறந்த இடத்தில்
  let ruling = null;
  try {
    const now = civilNow();
    const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const t = generateHoroscope(iso, hm, birth.lat, birth.lon, true, birth.ayanamsaKey || "lahiri", Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5);
    const moon = t.placements.find((p) => p.ta === "சந்திரன்");
    // கிழமை அதிபதி: நாள் உதயத்தில் தொடங்கும் — உதயத்துக்கு முன் முந்தைய கிழமையின் அதிபதி (முன்பு நள்ளிரவிலேயே மாறியது)
    let vedicDay = now.getDay();
    try { const sr = calcSunriseSunset(now, birth.lat, birth.lon, Number.isFinite(birth.tzOffset) ? birth.tzOffset : 5.5).sunrise; if (sr && Number.isFinite(sr.decimal) && now.getHours() + now.getMinutes() / 60 < sr.decimal) vedicDay = (vedicDay + 6) % 7; } catch (_) { /* keep civil day */ }
    const roles = [
      { role: "lagnaSign", planet: RASHI_LORD_NAME[t.lagna] },
      { role: "lagnaStar", planet: getNakshatraLord(nakIdxOf(t.lagnaFullLong)).name },
      { role: "moonSign", planet: moon ? RASHI_LORD_NAME[moon.rashiIdx] : null },
      { role: "moonStar", planet: moon ? getNakshatraLord(moon.nakIdx).name : null },
      { role: "day", planet: DAY_LORD[vedicDay] },
    ].filter((r) => r.planet);
    ruling = { at: `${iso} ${hm}`, roles, planets: uniq(roles.map((r) => r.planet)) };
  } catch (_) { ruling = null; }
  const rp = new Set(ruling ? ruling.planets : []);
  for (const s of significators) s.strong = s.all.filter((x) => rp.has(x));
  return { planets, cusps, significators, ruling };
}
