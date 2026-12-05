// ═══════════════════════════════════════════════════════════════════
// Swiss-anchored ephemeris grid for the in-Worker engine (2026-12-05)
//
// The birth chart is Swiss (fetchSwiss → parseBackendResponse). Everything else the engine
// evaluates — today's gochara, tithi/nakshatra end times, muhurta days, festivals/vratham,
// transit tables, ingress dates, prashna/jamakkol, push/WhatsApp panchangam — runs through
// generateHoroscope(), which was pure Meeus. This module fetches the backend's Swiss sidereal
// longitudes on a 6-hour grid, one calendar year per segment (/api/positions, ≈110 KB,
// ≈100 ms), turns them into (Swiss − Meeus) deltas (engine buildEphemerisSegment) and installs
// them with setEphemerisGrid(). The engine then interpolates the delta for every instant it
// computes (residual ≈2e-5°, scripts/test-eph-grid.mjs). Instants outside loaded years stay Meeus.
//
// Cache: built segments live in isolate memory (grows, LRU-capped); the raw JSON is also kept in
// KV `RL` for 90 days when the binding exists, so a cold isolate does not go to the backend.
// The installed grid is always the UNION of every cached year, so a route that loads year B
// never removes year A under a concurrent computation (engine state is module-level, like _tz).
// Off when EPHEMERIS_MODE !== "swiss" or EPH_GRID === "off"; any failure → no grid (silent;
// the chart/panchangam still comes out, exactly as before).
// ═══════════════════════════════════════════════════════════════════
import { setEphemerisGrid, buildEphemerisSegment, ephGridSlice, jdUtOf, civilNow } from "../../src/engine.js";

const STEP = 0.25;              // days (6 h)
const MAX_YEARS = 14;           // memory cap (≈95 KB per year)
const FAIL_TTL = 5 * 60_000;    // retry a failed year after 5 min
const mem = new Map();          // year → { seg } | { failAt } | { p: Promise }

export function ephEnabled(env) {
  return !!env && env.EPHEMERIS_MODE === "swiss" && !!env.SWISS_BACKEND_URL && env.EPH_GRID !== "off";
}

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

async function fetchYearRaw(env, year) {
  const kvKey = `eph:v1:${year}`;
  if (env.RL) { try { const raw = await env.RL.get(kvKey, "json"); if (raw && raw.success && raw.n) return raw; } catch (_) {} }
  const u = new URL(env.SWISS_BACKEND_URL.replace(/\/$/, "") + "/api/positions");
  u.search = new URLSearchParams({ start: String(jdUtOf(`${year}-01-01`, "00:00", 0)), step: String(STEP), n: String((isLeap(year) ? 366 : 365) * 4 + 1), node: "mean" }).toString();
  const res = await fetch(u, { headers: { "X-Internal-Token": env.INTERNAL_TOKEN || "" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null; // 404 = backend not yet deployed with /api/positions → Meeus, no alarm
  const raw = await res.json();
  if (!raw || !raw.success) return null;
  if (env.RL) { try { await env.RL.put(kvKey, JSON.stringify(raw), { expirationTtl: 90 * 86400 }); } catch (_) {} }
  return raw;
}

async function loadYear(env, year) {
  const hit = mem.get(year);
  if (hit) {
    if (hit.seg) return hit.seg;
    if (hit.p) return hit.p;
    if (hit.failAt && Date.now() - hit.failAt < FAIL_TTL) return null;
  }
  const p = (async () => {
    try {
      const raw = await fetchYearRaw(env, year);
      const seg = raw ? buildEphemerisSegment(raw) : null;
      if (seg) { mem.set(year, { seg, at: Date.now() }); trim(); return seg; }
    } catch (_) {}
    mem.set(year, { failAt: Date.now() });
    return null;
  })();
  mem.set(year, { p });
  return p;
}

function trim() {
  const keep = civilNow().getFullYear(); // today's year is what every route needs — never evicted
  const built = [...mem.entries()].filter(([y, v]) => v.seg && y !== keep).sort((a, b) => a[1].at - b[1].at);
  while (built.length > MAX_YEARS - 1) { const [y] = built.shift(); mem.delete(y); }
}

function install() {
  const segments = [...mem.values()].filter((v) => v.seg).map((v) => v.seg);
  setEphemerisGrid(segments.length ? { segments } : null);
  return segments.length;
}

// Make sure these calendar years are on the grid, then (re)install the union of all cached years.
// Returns { on, years } for the calc record. Call it as the LAST await before a synchronous computation.
export async function ephGridYears(env, years) {
  if (!ephEnabled(env)) { setEphemerisGrid(null); return { on: false, years: [] }; }
  const ys = [...new Set((years || []).filter((y) => Number.isInteger(y) && y >= 1900 && y <= 2099))].sort((a, b) => a - b);
  const segs = await Promise.all(ys.map((y) => loadYear(env, y)));
  const n = install();
  return { on: n > 0, years: ys.filter((_, i) => segs[i]) };
}

// Calendar years touched by [from + beforeDays, from + afterDays] (from = ISO date or Date; default today IST).
export function yearsAround(from, beforeDays = 0, afterDays = 0) {
  let d0;
  if (from instanceof Date) d0 = new Date(from.getTime());
  else if (typeof from === "string" && /^\d{4}-\d{2}-\d{2}/.test(from)) { const [y, m, d] = from.slice(0, 10).split("-").map(Number); d0 = new Date(y, m - 1, d, 12); }
  else d0 = civilNow();
  const a = new Date(d0.getTime() + beforeDays * 86400000), b = new Date(d0.getTime() + afterDays * 86400000);
  const out = [];
  for (let y = a.getFullYear(); y <= b.getFullYear(); y++) out.push(y);
  return out;
}

// Years for a birth-centred computation: today's window plus (optionally) the birth year.
export function yearsForBirth(birth, { natal = false, aheadDays = 400 } = {}) {
  const ys = yearsAround(null, -31, aheadDays);
  if (natal && birth && /^\d{4}-/.test(birth.dobISO || "")) ys.push(Number(birth.dobISO.slice(0, 4)));
  return ys;
}

// Window of the grid for the browser (public /api/eph-grid): deltas from 00:00 UT of `fromISO` for `days` days.
// The home panchangam card (client almanac, Meeus) installs it with setEphemerisGrid → same minute as the server.
// Returns null when the grid is off or the window is not fully covered (client then stays Meeus).
export async function ephGridWindow(env, fromISO, days) {
  if (!ephEnabled(env) || !/^\d{4}-\d{2}-\d{2}$/.test(fromISO || "")) return null;
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const chk = new Date(fy, fm - 1, fd);
  if (fy < 1950 || fy > 2099 || chk.getMonth() !== fm - 1 || chk.getDate() !== fd) return null; // real calendar date only
  const n = Math.max(2, Math.min(400, Math.round(Number(days) || 93) * 4 + 1));
  const jd0 = jdUtOf(fromISO, "00:00", 0);
  await ephGridYears(env, yearsAround(fromISO, -1, Math.ceil(n / 4) + 1));
  return ephGridSlice(jd0, n, STEP);
}

// Test/diagnostics only.
export function _ephGridReset() { mem.clear(); setEphemerisGrid(null); }
