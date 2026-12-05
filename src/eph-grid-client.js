// ═══════════════════════════════════════════════════════════════════
// Swiss grid for the browser's public panchangam (2026-12-05)
// The home card / calendar fallback / horai clock run the public almanac (Meeus) on the device so they
// work offline. The server runs the same engine on a Swiss-anchored grid (worker/src/ephgrid.js), so a
// tithi end time could differ by a minute or two. This module fetches a ~90-day window of that grid
// (numbers only — no astrology logic) and installs it in the device almanac, so home, calendar and the
// daily page show the same minute. Offline / before the first fetch / outside the window → plain Meeus.
// ═══════════════════════════════════════════════════════════════════
import { setEphemerisGrid } from "./almanac.js";
import { apiEphGrid } from "./api.js";

const KEY = "jn_eph_grid_v1";
const DAYS = 93;           // window length fetched
const REFRESH_DAYS = 60;   // refetch once the window start is this old (≈30 days of cover left)
export const EPH_GRID_EVENT = "jn-eph-grid";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function install(rec) {
  const g = rec && rec.grid;
  if (!g || !Number.isFinite(g.jd0) || !Array.isArray(g.d) || !Number.isInteger(g.n) || g.d.length !== g.n * 8) return false;
  setEphemerisGrid({ segments: [{ jd0: g.jd0, step: g.step || 0.25, n: g.n, d: Float64Array.from(g.d) }] });
  return true;
}

// Synchronous: install the cached window before the first render.
export function loadEphGrid() {
  try { return install(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { return false; }
}

// Fetch a fresh window when there is none or the cached one is getting old; re-renders listeners on success.
export async function refreshEphGrid(now = new Date()) {
  let rec = null;
  try { rec = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { rec = null; }
  const ageDays = rec && rec.from ? (now - new Date(rec.from + "T12:00:00")) / 86400000 : Infinity;
  if (rec && rec.grid && ageDays < REFRESH_DAYS) return false;
  const from = iso(new Date(now.getTime() - 3 * 86400000));
  const grid = await apiEphGrid(from, DAYS);
  if (!grid) return false;
  const next = { from, grid };
  if (!install(next)) return false;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  try { window.dispatchEvent(new CustomEvent(EPH_GRID_EVENT)); } catch {}
  return true;
}
