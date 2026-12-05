// ═══════════════════════════════════════════════════════════════════
// "இன்று" இடம் — src/now-place.js todayGeo / offOn / zoneForNowPlace + worker normalizeNowPlace + computeDailyBundle(now)
// todayGeo reads the DEVICE zone through Intl, so each zone case runs in a child node with TZ=<zone>.
// ═══════════════════════════════════════════════════════════════════
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

let pass = 0, fail = 0;
const check = (ok, msg) => { if (ok) pass++; else { fail++; console.log("  ✗ " + msg); } };
const here = fileURLToPath(new URL(".", import.meta.url));

// Child: TZ + optional saved place + birth → JSON of todayGeo
const CHILD = `
  const store = new Map(); globalThis.localStorage = { getItem: (k) => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const m = await import(process.argv[1]);
  const arg = JSON.parse(process.argv[2]);
  if (arg.saved) m.saveNowPlace(arg.saved);
  const g = m.todayGeo(arg.birth || null, new Date(arg.at || "2026-07-15T12:00:00Z"));
  const out = { lat: g.lat, lon: g.lon, off: g.off, tz: g.tz, name: g.name, source: g.source, away: g.away, zone: m.deviceZone() };
  if (arg.offOn) out.offOn = m.offOn(g, new Date(arg.offOn));
  console.log(JSON.stringify(out));
`;
const run = (tz, arg) => {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", CHILD, "--", new URL("../src/now-place.js", import.meta.url).href, JSON.stringify(arg)], { env: { ...process.env, TZ: tz }, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout.trim().split("\n").pop());
};
const chennai = { lat: 13.0827, lon: 80.2707, name: "சென்னை", tz: "", has: true };
const dubai = { lat: 25.2048, lon: 55.2708, name: "துபாய்", tz: "Asia/Dubai", has: true };

// 1) India device
let g = run("Asia/Kolkata", { birth: { ...chennai, lat: 8.7642, lon: 78.1348, name: "தூத்துக்குடி" } });
check(g.source === "birth" && g.name === "தூத்துக்குடி" && g.off === 5.5 && !g.away, "India device + India birth → birth city");
g = run("Asia/Kolkata", { birth: dubai });
check(g.source === "default" && g.name === "சென்னை" && g.off === 5.5 && !g.away, "India device + abroad birth → Chennai");
g = run("Asia/Kolkata", {});
check(g.source === "default" && g.off === 5.5, "India device, no profile → Chennai");
// 2) Abroad device
g = run("Asia/Dubai", { birth: chennai });
check(g.source === "zone" && g.name === "துபாய்" && g.off === 4 && g.away === true, "Dubai device + India birth → Dubai (zone city, away)");
g = run("Asia/Dubai", { birth: dubai });
check(g.source === "birth" && g.name === "துபாய்" && g.off === 4 && !g.away, "Dubai device + Dubai birth → birth city");
g = run("Europe/London", { birth: chennai, at: "2026-07-15T12:00:00Z", offOn: "2026-01-15T12:00:00Z" });
check(g.source === "zone" && g.off === 1 && g.offOn === 0, "London summer: zone city, BST +1; offOn in January = 0 (DST handled)");
g = run("America/New_York", { birth: chennai, at: "2026-01-15T12:00:00Z" });
check(g.source === "zone" && g.off === -5 && g.name === "நியூயார்க்", "New York winter −5");
// 3) Unknown zone → Chennai + IST, away
g = run("Pacific/Chatham", { birth: chennai });
check(g.source === "default" && g.off === 5.5 && g.away === true, "unknown zone → Chennai + IST, away");
// 4) Saved place: matching zone wins; mismatching zone ignored
g = run("Asia/Dubai", { birth: chennai, saved: { name: "அபுதாபி", lat: 24.4539, lon: 54.3773, tz: "Asia/Dubai" } });
check(g.source === "set" && g.name === "அபுதாபி" && g.off === 4, "saved city in device zone → set");
g = run("Asia/Dubai", { birth: chennai, saved: { name: "லண்டன்", lat: 51.5, lon: -0.12, tz: "Europe/London" } });
check(g.source === "zone" && g.name === "துபாய்", "saved city in another zone → ignored");
g = run("Asia/Kolkata", { birth: chennai, saved: { name: "மதுரை", lat: 9.9252, lon: 78.1198, tz: "Asia/Kolkata" } });
check(g.source === "set" && g.name === "மதுரை" && g.off === 5.5, "saved Indian city on an Indian device → set");
g = run("Asia/Dubai", { birth: chennai, saved: { name: "x", lat: 70, lon: 55, tz: "Asia/Dubai" } });
check(g.source === "zone", "saved |lat|>66 → ignored");

// 5) zoneForNowPlace
{
  const m = await import("../src/now-place.js");
  check(m.zoneForNowPlace("IN", 13, 80, () => "") === "Asia/Kolkata", "zoneForNowPlace: India");
  check(m.zoneForNowPlace("ae", 25, 55, (cc) => (cc === "ae" ? "Asia/Dubai" : "")) === "Asia/Dubai", "zoneForNowPlace: guess used");
  check(m.ZONE_CITY["Asia/Dubai"][0] === "துபாய்" && Object.keys(m.ZONE_CITY).length >= 40, "ZONE_CITY table");
}

// 6) Worker side: normalizeNowPlace + computeDailyBundle(now) — Dubai sunrise differs from the birth place's, Chennai unchanged
{
  const c = await import("../worker/src/compute.js");
  const zoneOff = (tz, y, m, d) => ({ "Asia/Dubai": 4, "Asia/Kolkata": 5.5, "Europe/London": m >= 4 && m <= 10 ? 1 : 0 })[tz] ?? 5.5;
  check(c.normalizeNowPlace({ lat: 25.2, lon: 55.27, tz: "Asia/Dubai" }, "2026-07-15", zoneOff)?.tzOffset === 4, "normalizeNowPlace Dubai");
  check(c.normalizeNowPlace({ lat: 40.71, lon: -74.0, tz: "Asia/Kolkata" }, "2026-07-15", zoneOff) === null, "normalizeNowPlace: place/clock mismatch (New York on IST) → null");
  check(c.normalizeNowPlace({ lat: 25.2, lon: 55.27, tz: "Asia/Kolkata" }, "2026-07-15", zoneOff)?.tzOffset === 5.5, "normalizeNowPlace: Dubai on IST clock within 3 h → kept (rule ஔ tolerance)");
  check(c.normalizeNowPlace({ lat: 80, lon: 55.27, tz: "Asia/Dubai" }, "2026-07-15", zoneOff) === null, "normalizeNowPlace: polar → null");
  check(c.normalizeNowPlace(null, "2026-07-15", zoneOff) === null && c.normalizeNowPlace({ lat: "x" }, "2026-07-15", zoneOff) === null, "normalizeNowPlace: bad → null");
  check(c.normalizeNowPlace({ lat: 13.08, lon: 80.27, tz: "bad zone!" }, "2026-07-15", zoneOff)?.tz === "Asia/Kolkata", "normalizeNowPlace: bad tz string → IST");
  const birth = { dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "x" };
  const h = c.buildHoroscope(birth, null);
  const dd = c.computeDasha(h, birth);
  const a = c.computeDailyBundle(h, dd, birth, "2026-07-15");
  const b = c.computeDailyBundle(h, dd, birth, "2026-07-15", { lat: 25.2048, lon: 55.2708, tzOffset: 4 });
  const toMin = (s) => { const [hh, mm] = String(s).split(":").map(Number); return hh * 60 + mm; };
  check(a.muhurtham.sunrise !== b.muhurtham.sunrise && Math.abs(toMin(a.muhurtham.sunrise) - toMin(b.muhurtham.sunrise)) > 15, `now-place changes sunrise (${a.muhurtham.sunrise} → ${b.muhurtham.sunrise})`);
  check(a.muhurtham.rahuKalam !== b.muhurtham.rahuKalam, "now-place changes Rahu kalam");
  check(a.currentDasha?.mahadasha?.name === b.currentDasha?.mahadasha?.name, "dasha unchanged by now-place");
  check(a.sadeSati?.active === b.sadeSati?.active, "sade sati unchanged by now-place");
  const a2 = c.computeDailyBundle(h, dd, birth, "2026-07-15", { lat: birth.lat, lon: birth.lon, tzOffset: 5.5 });
  check(a2.muhurtham.sunrise === a.muhurtham.sunrise && a2.today.tithi === a.today.tithi, "now == birth place → identical");
  // engine zone restored to IST for later computations in the same isolate
  check(c.useZone(birth) === undefined, "useZone callable");
}
console.log(`now-place: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
