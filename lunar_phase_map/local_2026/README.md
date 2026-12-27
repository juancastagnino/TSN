# Local lunar-direction fit: 14–18 December 2026

The user corrected the intended forum date from 2016 to **2026**. This experiment covers 2026-12-14 00:00 through 2026-12-18 00:00 at one-minute intervals: 5,761 geocentric timestamps. JPL Horizons DE441 apparent-of-date airless lunar RA/Dec is the reference. The exact time and location of the forum observation were not provided, so this is not yet a topocentric recreation. The equivalence of the simulator's moving equatorial frame and JPL's reference has not been independently established at sub-arcsecond precision.

The user's 2026 export and the independently generated baseline export have identical rounded Moon and Sun RA/Dec at all 5,761 timestamps. The fit itself uses unrounded Cartesian vectors. The JPL bundle is a copy of the user's matching 2026 bundle (SHA-256 `f95aa9d12de5945215f9db5ce4cd5f7168d5d92969badfad5945c38adcc68633`); baseline vector SHA-256 `2a6be32b58efc331aaa936c4a4e8378d8289d6f16c9a33ae00a51c5af45e8114`.

The fitted trial is an additional Earth-centred rotation on two fixed, data-dependent equatorial axes, using a constant and the first two lunar-phase harmonics. It uses ten scalar coefficients fitted to every tenth minute across the four days; it does not change the existing modulation coefficients. It is implemented by `src/utils/localLunarExperiment2026.js` and opt-in `REACT_APP_LUNAR_LOCAL_2026_TRIAL=true`; it is not windowed and can alter other dates. Both 2016 and 2026 trials are disabled by default. The normal build was restored after the controlled simulator export.

| Geocentric angular separation from JPL | RMS | Maximum |
|---|---:|---:|
| Baseline, all one-minute samples | 185.842″ | 259.002″ |
| Four-day fit, actual simulator, all samples | 0.0551″ | 0.1973″ |
| Same fit, intermediate one-minute samples not selected for fitting | 0.0550″ | 0.1963″ |
| Separate three-day fit, extrapolated to fourth day (offline estimate) | 1.016″ | 2.400″ |

The 5,184 interleaved samples check interpolation close to training points; they are not independent measurements. The fourth-day entry is a different fit that did not use that day's reference positions, and is not the separately executed four-day simulator export. Neither establishes global model accuracy or a physical mechanism. The finite-window fit is tuned directly to JPL apparent positions.

The simulator trial vector export reproduces the offline four-day fit; Moon geocentric range changed by at most 7.6e-9 km due to numerical roundoff, and the Sun vector was identical. Both rounded-distance audits report Moon range mean/RMS error -101.9/818.3 km relative to JPL; this experiment did not fit distance. Topocentric direction can be affected by distance, and cannot be validated at sub-arcsecond accuracy with this geocentric-only result.

`local_fit.json` contains coefficients, fit/holdout statistics, and hashes. `comparison_precise_baseline.csv` and `comparison_precise_trial.csv` contain minute-by-minute unrounded RA/Dec comparisons; reports are in `reports/`. `distance_baseline.md` and `distance_trial.md` contain the range audits. The simulator's usual text ephemeris rounds RA to whole seconds of time, which can hide sub-arcsecond differences. FFT output from a four-day record should not be interpreted as determining long-period lunar frequencies.
