#!/usr/bin/env python3
"""
Swiss-Ephemeris reference fixture generator → scripts/fixtures/swiss-ref.json

Independent cross-verification source for the in-Worker engine (src/engine.js):
the SAME library and settings the live backend (jothida-api / app.py) uses, so
`node scripts/test-swiss-cross.mjs` proves the local fallback engine agrees with
the Swiss path (and catches astronomical regressions in either).

Frames are kept consistent with the engine on purpose:
  • sidereal longitudes formed by Swiss itself (swe.calc_ut with FLG_SIDEREAL, SIDM_LAHIRI):
    mean-equinox-of-date tropical minus the mean Lahiri ayanamsa, i.e. nutation-free —
    the engine's convention too (its Sun/Moon/planets are mean-equinox, no nutation).
    NOTE: calc_ut WITHOUT FLG_SIDEREAL is true-equinox (apparent); subtracting
    get_ayanamsa_ut (mean) from that leaves ±17" of nutation — do not do that.
  • Rahu = MEAN node (engine NODE_TYPE = "mean"); Ketu = Rahu + 180
  • ascendant from swe.houses(..., b'P') (Placidus only supplies the asc point;
    houses themselves are whole-sign in both implementations)
  • birth times are IST wall clock, fixed tz +5:30 (the test passes tz=5.5 to the
    engine explicitly); JD(UT) = julday(local) − 5.5/24, which also handles the
    day roll-over exactly.
  • no ephemeris files → Swiss falls back to Moshier (≈1″ planets, ≈few″ Moon),
    far below the tolerances we assert.

Needs: pip install pyswisseph==2.10.3.2   (same pin as the backend)
Run:   python3 scripts/gen-swiss-ref.py
Deterministic (seeded) — regenerating gives the identical file.
"""
import json
import random
from pathlib import Path

import swisseph as swe

OUT = Path(__file__).resolve().parent / "fixtures" / "swiss-ref.json"
TZ = 5.5
# FLG_SIDEREAL: let Swiss form the sidereal longitude itself (mean-equinox tropical −
# mean ayanamsa → nutation-free). Pairing calc_ut's default TRUE-equinox apparent
# longitude with get_ayanamsa_ut (which is MEAN) leaves ±17" of nutation behind —
# that pairing was the first version of this generator (and of the live backend).
FLAGS = swe.FLG_SWIEPH | swe.FLG_SPEED | swe.FLG_SIDEREAL
BODIES = [
    ("sun", swe.SUN), ("moon", swe.MOON), ("mars", swe.MARS), ("mercury", swe.MERCURY),
    ("jupiter", swe.JUPITER), ("venus", swe.VENUS), ("saturn", swe.SATURN),
    ("rahuMean", swe.MEAN_NODE),
]

# Every ayanamsa system the app offers (keys = engine AYANAMSA_SYSTEMS / backend AYANAMSA_MODES).
# The fixture carries each system's ayanamsa value per birth so the engine's fallback formulas
# are verified against Swiss, not just Lahiri.
AY_MODES = {
    "lahiri": swe.SIDM_LAHIRI, "kp": swe.SIDM_KRISHNAMURTI, "raman": swe.SIDM_RAMAN,
    "fagan_bradley": swe.SIDM_FAGAN_BRADLEY, "yukteshwar": swe.SIDM_YUKTESHWAR,
}

swe.set_ephe_path(None)
swe.set_sid_mode(swe.SIDM_LAHIRI)


def row(y, m, d, hh, mm, lat, lon):
    jd = swe.julday(y, m, d, hh + mm / 60.0) - TZ / 24.0   # local IST → UT, exact roll-over
    ayan = swe.get_ayanamsa_ut(jd)
    out = {
        "dob": f"{y:04d}-{m:02d}-{d:02d}", "tob": f"{hh:02d}:{mm:02d}",
        "lat": lat, "lon": lon, "jdUt": round(jd, 6), "ayan": round(ayan, 6),
    }
    for key, body in BODIES:
        pos, _ = swe.calc_ut(jd, body, FLAGS)
        out[key] = round(pos[0] % 360.0, 4)
        out[key + "Speed"] = round(pos[3], 5)            # deg/day (sidereal longitude rate), <0 = retrograde
        out[key + "Lat"] = round(pos[1], 4)              # ecliptic latitude, deg (+north)
    # Sidereal ascendant from Swiss itself (houses() alone gives the true-equinox asc).
    cuspsP, ascmc = swe.houses_ex(jd, lat, lon, b"P", swe.FLG_SIDEREAL)
    asc = ascmc[0]
    out["lagna"] = round(asc % 360.0, 4)
    out["mc"] = round(ascmc[1] % 360.0, 4)                    # sidereal MC
    out["armc"] = round(ascmc[2] % 360.0, 4)                  # RAMC = local sidereal time (deg)
    out["obliquity"] = round(swe.calc_ut(jd, swe.ECL_NUT)[0][0], 6)
    out["cuspsP"] = [round(c % 360.0, 4) for c in cuspsP[:12]]  # Placidus, sidereal
    cuspsO = swe.houses_ex(jd, lat, lon, b"O", swe.FLG_SIDEREAL)[0]
    out["cuspsO"] = [round(c % 360.0, 4) for c in cuspsO[:12]]  # Porphyry (Sripati madhya), sidereal
    # Ayanamsa value (mean equinox, i.e. nutation-free) under each offered system.
    for key, mode in AY_MODES.items():
        swe.set_sid_mode(mode)
        out["ay_" + key] = round(swe.get_ayanamsa_ut(jd), 6)
    swe.set_sid_mode(swe.SIDM_LAHIRI)   # positions above are Lahiri; restore for the next row
    return out


def main():
    rng = random.Random(20261130)
    rows = []
    # Fixed births used while verifying the live Swiss path on 2026-11-30.
    for y, m, d, hh, mm, lat, lon in [
        (1981, 1, 29, 10, 51, 8.7642, 78.1348),     # Tuticorin (CLAUDE.md sample)
        (1987, 8, 10, 10, 22, 10.8071, 78.6881),    # Trichy
        (2012, 11, 10, 9, 20, 9.9261, 78.1141),     # Madurai
    ]:
        rows.append(row(y, m, d, hh, mm, lat, lon))
    # 300 seeded births, 1900–2099. Half India-weighted, half worldwide (|lat| ≤ 60:
    # Placidus asc is undefined past the polar circle and no user lives there).
    while len(rows) < 303:
        y = rng.randint(1900, 2099); m = rng.randint(1, 12); d = rng.randint(1, 28)
        hh = rng.randint(0, 23); mm = rng.randint(0, 59)
        if rng.random() < 0.5:
            lat = round(rng.uniform(8.0, 35.0), 4); lon = round(rng.uniform(68.0, 97.0), 4)
        else:
            lat = round(rng.uniform(-60.0, 60.0), 4); lon = round(rng.uniform(-180.0, 180.0), 4)
        rows.append(row(y, m, d, hh, mm, lat, lon))

    doc = {
        "note": ("Swiss Ephemeris (pyswisseph " + swe.version + ", Moshier, no SE files) reference: "
                 "sidereal Lahiri (SIDM_LAHIRI, get_ayanamsa_ut) geocentric apparent longitudes of date, "
                 "MEAN node, ascendant via houses('P'). IST wall clock, tz +5:30 fixed. "
                 "Generated by scripts/gen-swiss-ref.py (seed 20261130) — do not edit by hand."),
        "swissVersion": swe.version,
        "tz": TZ,
        "rows": rows,
    }
    OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"wrote {OUT} ({len(rows)} rows, swisseph {swe.version})")


if __name__ == "__main__":
    main()
