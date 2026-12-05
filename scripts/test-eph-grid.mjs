// ═══════════════════════════════════════════════════════════════════
// SWISS-ANCHORED EPHEMERIS GRID — src/engine.js setEphemerisGrid / buildEphemerisSegment
// (fixture scripts/fixtures/swiss-grid-ref.json from scripts/gen-swiss-grid-ref.py)
//
// Production: the birth chart comes from the Swiss backend; every other instant the engine
// evaluates (gochara, tithi/nakshatra end times, muhurta, festivals, transit tables, prashna)
// is Meeus corrected by the interpolated (Swiss − Meeus) delta of the installed grid
// (worker/src/ephgrid.js). This test proves: inside a segment the engine reproduces Swiss to
// TOL; outside it is byte-identical to the plain engine; the day-ahead speed path stays
// consistent; two segments and segment edges are handled; malformed grids are rejected.
// ═══════════════════════════════════════════════════════════════════
import fs from "node:fs";
import * as m from "../src/engine.js";

const F = JSON.parse(fs.readFileSync(new URL("./fixtures/swiss-grid-ref.json", import.meta.url), "utf8"));
const KEYS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu"];
// Max |engine+grid − Swiss|, degrees. The grid is rounded to 1e-5° and linearly interpolated over
// 6 h; the Meeus error it corrects is a smooth, slowly varying function, so the residual is far
// below the raw engine budget (Moon 0.012°, Mars 0.09°). Measured (2026-12-05): see summary line.
const TOL = 0.0002; // measured max 0.00002° (2026-12-05); 10× margin
const diff = (a, b) => { let d = a - b; if (d > 180) d -= 360; if (d < -180) d += 360; return Math.abs(d); };

let pass = 0, fail = 0;
const worst = {};
const check = (ok, msg) => { if (ok) pass++; else { fail++; console.log("  ✗ " + msg); } };
const bump = (k, e) => { worst[k] = Math.max(worst[k] || 0, e); };

const longsAt = (jd, lightweight = true) => {
  const { dob, tob } = m.jdToCivilUtc(jd);
  const h = m.generateHoroscope(dob, tob, 13.0827, 80.2707, lightweight, "lahiri", 0);
  return { h, L: h.placements.slice(0, 8).map((p) => p.fullLongExact) };
};

// 0) jdToCivilUtc round-trips through generateHoroscope's own JD (≤ 0.01 s)
for (const r of F.inside.slice(0, 50)) {
  const { dob, tob } = m.jdToCivilUtc(r.jdUt);
  const [y, mo, d] = dob.split("-").map(Number);
  check(y >= 2025 && y <= 2027 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && /^\d{2}:\d{2}:\d{2}\.\d{4}$/.test(tob), `jdToCivilUtc shape ${dob} ${tob}`);
  const back = m.jdUtOf(dob, tob, 0);
  check(Math.abs(back - r.jdUt) < 1.2e-7, `jdToCivilUtc round-trip ${r.jdUt} → ${back}`);
}

// 1) Plain engine (no grid): record its own values and its raw error vs Swiss for the summary
m.setEphemerisGrid(null);
const plainInside = F.inside.map((r) => longsAt(r.jdUt).L);
const plainOutside = F.outside.map((r) => longsAt(r.jdUt).L);
for (let i = 0; i < F.inside.length; i++) KEYS.forEach((k, j) => bump("raw:" + k, diff(plainInside[i][j], F.inside[i][k])));
check(longsAt(F.inside[0].jdUt).h.ephCorrected === false, "ephCorrected false without a grid");

// 2) Build segments from the backend-shaped JSON and install them
const segs = F.segments.map((raw) => m.buildEphemerisSegment(raw));
check(segs.every((s) => s && s.d instanceof Float64Array && s.d.length === s.n * 8), "segments built");
// Deltas themselves must be small (they ARE the engine's documented Meeus error) and never wrap
for (const s of segs) { let mx = 0; for (let i = 0; i < s.d.length; i++) mx = Math.max(mx, Math.abs(s.d[i])); check(mx < 0.1, `segment deltas bounded (max ${mx.toFixed(4)}°)`); bump("delta", mx); }
m.setEphemerisGrid({ segments: segs.slice().reverse() }); // unsorted on purpose → setEphemerisGrid sorts
check(m.getEphemerisGrid().segments[0].jd0 < m.getEphemerisGrid().segments[1].jd0, "segments sorted by jd0");

// 3) Inside: engine + grid == Swiss within TOL (lightweight and full paths)
let insideWorst = 0;
F.inside.forEach((r, i) => {
  const { h, L } = longsAt(r.jdUt, i % 7 === 0 ? false : true);
  check(h.ephCorrected === true, `ephCorrected at ${r.jdUt}`);
  KEYS.forEach((k, j) => {
    const e = diff(L[j], r[k]);
    bump("grid:" + k, e); insideWorst = Math.max(insideWorst, e);
    check(e <= TOL, `${k} @${r.jdUt}: engine+grid ${L[j].toFixed(5)} vs Swiss ${r[k]} (Δ ${e.toFixed(5)}°)`);
  });
  // Ketu = Rahu + 180 exactly
  check(diff(h.placements[8].fullLongExact, (L[7] + 180) % 360) < 1e-9, `Ketu opposite Rahu @${r.jdUt}`);
});

// 4) Outside the segments: byte-identical to the plain engine, flag false
F.outside.forEach((r, i) => {
  const { h, L } = longsAt(r.jdUt);
  check(h.ephCorrected === false, `outside: ephCorrected false @${r.jdUt}`);
  check(L.every((v, j) => v === plainOutside[i][j]), `outside: unchanged @${r.jdUt}`);
});

// 5) Full path consistency: speed = corrected(T+1) − corrected(T); retrograde flag agrees with Swiss sign
//    at a few instants (Mars/Mercury/Venus speeds from the fixture are not stored — compare against the
//    plain engine's flag instead: the correction (≤0.1°) must not flip a flag away from station).
{
  const r = F.inside[3];
  m.setEphemerisGrid(null);
  const plain = longsAt(r.jdUt, false).h;
  m.setEphemerisGrid({ segments: segs });
  const corr = longsAt(r.jdUt, false).h;
  for (let j = 0; j < 7; j++) {
    const ps = plain.placements[j].speed, cs = corr.placements[j].speed;
    check(Math.abs(ps - cs) < 0.02, `${KEYS[j]} speed stable (${ps} → ${cs})`);
    if (Math.abs(ps) > 0.05) check(plain.placements[j].isRetrograde === corr.placements[j].isRetrograde, `${KEYS[j]} retrograde flag stable`);
  }
}

// 6) Segment edges: last grid point of a segment and 1 µday before the end are corrected; just past it not
{
  const s2 = segs[1], end = s2.jd0 + (s2.n - 1) * s2.step;
  check(m.ephGridDelta(end) !== null && m.ephGridDelta(end - 1e-6) !== null, "delta at/just before segment end");
  check(m.ephGridDelta(end + 1e-3) === null, "no delta past segment end");
  check(m.ephGridDelta(segs[0].jd0) !== null, "delta at first grid point");
  // between the two segments (Dec 31 2025 → Jan 1 2026 both covered): continuous within 2e-4°
  const a = m.ephGridDelta(segs[1].jd0 - 1e-6), b = m.ephGridDelta(segs[1].jd0 + 1e-6);
  check(a && b && KEYS.every((_, j) => Math.abs(a[j] - b[j]) < 2e-4), "deltas continuous across the segment boundary");
}

// 7) Malformed input is rejected, never installed
check(m.buildEphemerisSegment(null) === null, "null raw rejected");
check(m.buildEphemerisSegment({ jd0: 1, step: 0.25, n: 3, bodies: { sun: [1, 2] } }) === null, "short arrays rejected");
check(m.buildEphemerisSegment({ ...F.segments[0], n: 1 }) === null, "n<2 rejected");
m.setEphemerisGrid({ segments: [] }); check(m.getEphemerisGrid() === null, "empty grid → null");
m.setEphemerisGrid(undefined); check(m.getEphemerisGrid() === null, "undefined → null");

// 8) Window slice for the browser (ephGridSlice → setEphemerisGrid as the only segment == full grid at those instants)
{
  m.setEphemerisGrid({ segments: segs });
  const jd0 = segs[1].jd0 + 40, n = 93 * 4 + 1;
  const w = m.ephGridSlice(jd0, n);
  check(w && w.n === n && w.d.length === n * 8 && w.step === 0.25 && w.jd0 === jd0, "slice shape");
  check(m.ephGridSlice(segs[1].jd0 + (segs[1].n - 1) * 0.25 - 1, 20) === null, "slice past the grid end → null");
  check(m.ephGridSlice(jd0, 1) === null && m.ephGridSlice(NaN, 5) === null, "slice bad args → null");
  const full = F.inside.filter((r) => r.jdUt >= jd0 && r.jdUt <= jd0 + (n - 1) * 0.25).slice(0, 60);
  const ref = full.map((r) => longsAt(r.jdUt).L);
  // JSON round trip, as the client receives it
  const wire = JSON.parse(JSON.stringify(w));
  m.setEphemerisGrid({ segments: [{ jd0: wire.jd0, step: wire.step, n: wire.n, d: Float64Array.from(wire.d) }] });
  full.forEach((r, i) => {
    const { h, L } = longsAt(r.jdUt);
    check(h.ephCorrected === true, `slice-only: corrected @${r.jdUt}`);
    KEYS.forEach((k, j) => check(diff(L[j], ref[i][j]) < 2e-5 && diff(L[j], r[k]) <= TOL, `slice-only ${k} @${r.jdUt} matches full grid/Swiss`));
  });
  check(longsAt(jd0 - 5).h.ephCorrected === false, "slice-only: outside window → Meeus");
  m.setEphemerisGrid({ segments: segs });
}

const fmt = (k) => `${k}=${(worst[k] || 0).toFixed(5)}`;
console.log(`eph-grid: ${pass} passed, ${fail} failed · Swiss ${F.swissVersion} (${F.ephemerisFiles}) · segments ${segs.map((s) => s.n).join("+")} pts`);
console.log(`  raw Meeus error (max°): ${KEYS.map((k) => fmt("raw:" + k)).join(" ")}`);
console.log(`  with grid   (max°): ${KEYS.map((k) => fmt("grid:" + k)).join(" ")} · worst ${insideWorst.toFixed(6)} (TOL ${TOL})`);
if (fail) process.exit(1);
