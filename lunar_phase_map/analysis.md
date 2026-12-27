# Lunar residual phase map

Input: 2000-06-21 00:00:00 to 2026-06-21 00:00:00, 75,969 samples, cadence 3 hours.
Moon residual CSV SHA-256 `0596cf8c8478a0d49c91e4f08a4d5c2f54d9e468011ccec2bf2034b7dff74bdd`; Sun residual CSV SHA-256 `875b478d0dafba12c5342ecc2816a3a2336335d1a7d7e274606b6fb7baa06fe5`.
Training before `2013-06-21 00:00:00`, evaluation on or after it. Earlier iterations used both periods: the evaluation is not an independent holdout.

Node, solar and apsidal angles are approximate diagnostic proxies: apparent-of-date RA/Dec are converted with fixed J2000-like obliquity, not the model XZ vectors. An export is necessary before model conclusions.

The two-year window fit describes dDec with one sinusoid at approximate lunar argument of latitude plus a mean. Amplitude and phase can include other nearby frequencies, so they do not uniquely establish a nodal cause.

| Window | Dec RMS ° | Amplitude ° | Phase ° | Node mid ° | Apsis proxy mid ° | Sun proxy mid ° |
|---|---:|---:|---:|---:|---:|---:|
| 2000–2002 | 0.08845 | 0.12253 | -42.5 | -83.3 | -131.3 | -0.4 |
| 2002–2004 | 0.07065 | 0.09727 | -48.5 | -122.0 | -39.9 | -0.3 |
| 2004–2006 | 0.05751 | 0.07778 | -41.8 | -160.7 | 31.1 | -0.3 |
| 2006–2008 | 0.05070 | 0.06806 | -21.2 | 160.6 | 121.8 | -0.3 |
| 2008–2010 | 0.06677 | 0.09070 | -7.4 | 121.8 | -166.0 | -0.3 |
| 2010–2012 | 0.08488 | 0.11730 | -7.0 | 83.1 | -76.5 | -0.3 |
| 2012–2014 | 0.10106 | 0.14078 | -14.1 | 44.4 | -3.5 | -0.3 |
| 2014–2016 | 0.10859 | 0.15202 | -20.2 | 5.7 | 85.4 | -0.3 |
| 2016–2018 | 0.10929 | 0.15229 | -28.5 | -33.0 | 159.6 | -0.2 |
| 2018–2020 | 0.10486 | 0.14632 | -34.0 | -71.7 | -113.1 | -0.2 |
| 2020–2022 | 0.08840 | 0.12275 | -39.7 | -110.4 | -36.9 | -0.2 |
| 2022–2024 | 0.07483 | 0.10294 | -37.3 | -149.1 | 48.9 | -0.2 |
| 2024–2026 | 0.06324 | 0.08634 | -23.0 | 172.2 | 126.8 | -0.2 |

Candidate rotations are fit jointly to RA and Dec on the training interval. They preserve the norm of each geocentric vector mathematically; distance was not taken from the CSV and topocentric distances are not guaranteed unchanged.

| Candidate | Train Dec RMS before → after ° | Train sep RMS before → after ° | Evaluation Dec RMS before → after ° | Evaluation sep RMS before → after ° |
|---|---:|---:|---:|---:|
| node+apsis | 0.07348 → 0.02474 | 0.08467 → 0.04374 | 0.09415 → 0.05535 | 0.10544 → 0.06785 |
| node | 0.07348 → 0.02841 | 0.08467 → 0.04628 | 0.09415 → 0.04327 | 0.10544 → 0.05761 |
| 2node | 0.07348 → 0.06445 | 0.08467 → 0.07583 | 0.09415 → 0.10601 | 0.10544 → 0.11716 |
| node-apsis | 0.07348 → 0.07102 | 0.08467 → 0.08237 | 0.09415 → 0.09928 | 0.10544 → 0.11046 |
| node+2apsis | 0.07348 → 0.07113 | 0.08467 → 0.08246 | 0.09415 → 0.09909 | 0.10544 → 0.11030 |
| node-2apsis | 0.07348 → 0.07306 | 0.08467 → 0.08426 | 0.09415 → 0.09475 | 0.10544 → 0.10603 |
| node-2solar | 0.07348 → 0.07341 | 0.08467 → 0.08456 | 0.09415 → 0.09416 | 0.10544 → 0.10549 |
| node-solar | 0.07348 → 0.07338 | 0.08467 → 0.08458 | 0.09415 → 0.09425 | 0.10544 → 0.10555 |
| node+solar | 0.07348 → 0.07340 | 0.08467 → 0.08458 | 0.09415 → 0.09425 | 0.10544 → 0.10549 |
| 2D-M-node | 0.07348 → 0.07341 | 0.08467 → 0.08462 | 0.09415 → 0.09412 | 0.10544 → 0.10540 |
| node+2solar | 0.07348 → 0.07345 | 0.08467 → 0.08464 | 0.09415 → 0.09419 | 0.10544 → 0.10549 |
| fixed | 0.07348 → 0.07346 | 0.08467 → 0.08466 | 0.09415 → 0.09451 | 0.10544 → 0.10581 |

Candidate coefficients and RA metrics are in `candidate_rotations.csv`; the full time map is in `two_year_phase_windows.csv`. Results are exploratory fits to JPL residuals, not evidence of a physical mechanism.
