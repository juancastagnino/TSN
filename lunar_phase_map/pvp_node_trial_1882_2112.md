# PVP-dependent nodal orientation trial

Baseline: `tychos-research/TSN/reports` run `new tests v1 vs JPL`, 1882-06-21 to 2112-06-21, 84,007 daily geocentric samples. Input provenance TYCHOS SHA-256 `a1ac65d0ef0fff7397bb7d1ae827df72aebfd464816ecb4e172fba6a69aedd3d`; JPL SHA-256 `3f6306abb428a966ae87002fb85405b5e057ae72358ba38ea3f6d13ef54ca556`. The export does not embed all settings, and the PVP-linked geometry is an exploratory fit, not a physical conclusion.

The two-year phase map for 1882–2026 (`after_node_1882_2026/analysis.md`) shows that the dominant lunar declination residual near 27.2 days changes amplitude and phase with epoch. Nearby components, frame and source differences can produce similar behaviour; the map does not identify its cause.

`pvp_modulated_node_scan.py` tried two bounded rotations. Both were fit to 1882–1970 and examined on 1970–2026, which had influenced previous research. A three-parameter PVP-only axis had a better selection-period RMS but degraded the previously inspected 2026–2112 interval, and was not implemented. A six-parameter node-phase rotation whose amplitude is multiplied by the sine of the Earth's PVP phase relative to the 2000-06-21 12:00 model epoch gave:

| Interval | RA RMS before → estimated after ° | Dec RMS before → estimated after ° | Angular separation RMS before → estimated after ° |
|---|---:|---:|---:|
| 1882–1970 fit | 0.047679 → 0.047991 | 0.037906 → 0.032114 | 0.059408 → 0.056111 |
| 1970–2026 previously used | 0.041664 → 0.041678 | 0.056138 → 0.055987 | 0.068891 → 0.068775 |
| 2026–2112 previously inspected | 0.050443 → 0.047544 | 0.113499 → 0.096989 | 0.123499 → 0.107264 |
| 1882–2112 combined | 0.047370 → 0.046361 | 0.078319 → 0.068375 | 0.090603 → 0.081599 |

These are residual-domain approximations using rounded exported directions; no full simulator export has yet verified them. The future interval was examined before this candidate was chosen, so it is **not** an independent holdout. A 1600–1800 comparison with this exact preceding model is not available in the current saved raw files; a new matched daily export and JPL data are needed. Rates fitted to 1882–1970 alone may extrapolate poorly. The zero effect at the 2000 model epoch is an explicit parameterization choice, not a derived physical fact. Coefficients are around one degree at full sine amplitude, although the PVP phase only changes a small fraction of a cycle during these centuries; millennial behaviour has not been validated.

Implementation: `LUNAR_PVP_NODE_TRIAL_ENABLED` enables the added rotation after the preceding trials. It uses the model's actual Earth PVP speed, actual lunar-node phase, and sine of the PVP phase change since the epoch. The existing lunar geometry and previous nodal refinement remain intact. Set the new flag false to return to the verified 1882–2112 baseline. The operation mathematically preserves geocentric Earth–Moon distance, but the full simulator range audit must confirm it. Topocentric range can change under a geocentric rotation. Verify Sun stability, exact matching times and JPL reference, and do not infer that the common-frame issue is resolved.

## Full simulator export

`new tests v2 vs JPL`: 84,007 daily samples, 1882-06-21 to 2112-06-21. TYCHOS SHA-256 `ea7da74e7753ab10a97d64c8f5e2894bfd439aa0481095c2ef35d972ed946dac`; JPL SHA-256 `3f6306abb428a966ae87002fb85405b5e057ae72358ba38ea3f6d13ef54ca556` matches the earlier run. Coordinates and timestamps in the JPL comparison match the earlier saved baseline exactly; Sun TYCHOS RA/Dec is identical. The export settings are not embedded in the report.

| Interval | Separation RMS before → simulator after ° |
|---|---:|
| 1882–1970 fit | 0.059408 → 0.056104 |
| 1970–2026 previously inspected | 0.068891 → 0.068782 |
| 2026–2112 previously inspected | 0.123499 → 0.107260 |
| 1882–2112 overall | 0.090603 → 0.081597 |

Overall Moon RA mean/RMS 0.015184/0.047370 → 0.015208/0.046355 deg; Dec -0.000860/0.078319 → -0.000855/0.068376 deg; mean separation 0.076531 → 0.070344 deg. Range mean/RMS is unchanged to displayed precision, -552.3/3102.6 km. The 27.213-day Dec FFT peak was 0.0635 → 0.0645 deg, so the result does not show that peak was eliminated. The 2026–2112 interval was inspected when selecting this candidate; it is not a blind validation. A controlled 1600–1800 on/off test is still required, especially since the epoch-dependent PVP factor grows farther from the chosen 2000 anchor.

## 1600–1800 PVP–node on; controlled off run pending

The user exported the active model with PVP–node on for 1600-06-21 through 1800-06-21 at one-day cadence, 73,049 samples. Moon RA mean/RMS 0.066628/0.091688 deg; Dec -0.000928/0.138828; angular separation mean/RMS 0.147540/0.164465. Sun separation mean/RMS 0.109577/0.130120 deg. Moon range mean/RMS -552.2/3102.8 km (`distance_1600_1800_pvp_node_on.md`), computed from input hashes matching the report: TYCHOS `f31fc7ef5f003a7059e547b9c99cfb0843530cef10942c0cda276f9af04c6fc0`, JPL `83eaa77696b929d9d13dd697e540bd11d6e68cc5e03eb03f7f870d279ba4d4c5`. An older, different configuration had Moon separation RMS 0.209243 deg and Sun 0.130120 deg, but it lacked the later node refinement as well as PVP–node; bundle hash differs and exact JPL row equality has not been checked. It cannot isolate the PVP–node contribution. The broader historical Sun issue is not being investigated in this iteration.

The PVP–node flag is temporarily false for the authorized A/B run; the preceding node refinement stays enabled. On-run Moon and Sun residual CSVs were saved under the system temporary directory as `tychos_1600_1800_pvp_on_moon.csv` and `tychos_1600_1800_pvp_on_sun.csv` to allow exact timestamp and JPL comparison without retaining a separate reports directory. After testing, choose whether to restore the flag based on results; the temp files may not persist indefinitely.

## 1600–1800 controlled comparison

The follow-up export with only the PVP–node flag switched off matched all 73,049 timestamps and JPL Sun/Moon RA and Dec exactly against the on-run; exported TYCHOS Sun coordinates were also identical. The off-run TYCHOS SHA-256 is `ec70e715f917b96c01f3a3dc514420cbf585d39f34b4693dc2a52af4b9cdb7a2`; JPL SHA-256 `83eaa77696b929d9d13dd697e540bd11d6e68cc5e03eb03f7f870d279ba4d4c5`. The user-supplied label was unchanged, and the exports do not embed settings; the flag was explicitly toggled in the code between runs.

| Interval | Separation RMS without → with PVP–node ° |
|---|---:|
| 1600–1650 | 0.288992 → 0.205117 |
| 1650–1700 | 0.245751 → 0.174947 |
| 1700–1750 | 0.208793 → 0.149348 |
| 1750–1800 | 0.161348 → 0.114938 |
| 1600–1800 | 0.231050 → 0.164465 |

Overall Moon RA RMS 0.099203 → 0.091688 deg; Dec RMS 0.210239 → 0.138828 deg. Geocentric distance audit mean/RMS -552.2/3102.8 km in both runs at displayed precision. The earlier interval was outside the fitting range of this candidate, although parts of it had been inspected in previous research and neither historical ephemerides nor coordinate-frame conventions are independent observations of the mechanism. The Sun's separate residual is unchanged by the switch. The flag was restored true after the A/B test. Improved empirical transfer does not establish physical causation or validate extrapolation across a full PVP cycle.
