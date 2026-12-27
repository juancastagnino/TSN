# Mean-obliquity coordinate diagnostic

1600-06-21 00:00:00 to 1800-06-21 00:00:00; 73,049 matching timestamps.
Sun CSV SHA-256 `9867f31a07475427b184ee80acaaf6bab04517fd4781978752ec9ab7c971e9f2`; Moon CSV SHA-256 `dee16d3a77d83ac111fbed8a20d460adfdf74cd099d16fe58e7270f40e8707f1`.

Diagnostic only: rotate each exported direction about the equatorial RA=0 axis by the IAU 2006 mean-obliquity difference from J2000. Both bodies receive the same rotation. This assumes compatible axes and neglects nutation, precession in longitude, apparent-light corrections, and the model’s moving frame; it is not a full ICRF/true-of-date transform or a physical change. UTC is used as a negligible approximation to TT for this slow polynomial.

| Body | Interval | RA RMS before → after ° | Dec RMS before → after ° | Separation RMS before → after ° |
|---|---|---:|---:|---:|
| Sun | 1600–1650 | 0.163749 → 0.163971 | 0.048407 → 0.033204 | 0.162778 → 0.159113 |
| Sun | 1650–1700 | 0.139199 → 0.139441 | 0.041282 → 0.027329 | 0.138558 → 0.135275 |
| Sun | 1700–1750 | 0.116125 → 0.116387 | 0.034270 → 0.021702 | 0.115721 → 0.112879 |
| Sun | 1750–1800 | 0.093238 → 0.093522 | 0.026939 → 0.015924 | 0.092946 → 0.090633 |
| Sun | 1600–1800 | 0.130737 → 0.130979 | 0.038560 → 0.025367 | 0.130120 → 0.127055 |
| Moon | 1600–1650 | 0.109660 → 0.109329 | 0.244365 → 0.240875 | 0.266312 → 0.262987 |
| Moon | 1650–1700 | 0.103616 → 0.103492 | 0.199365 → 0.198921 | 0.223051 → 0.222604 |
| Moon | 1700–1750 | 0.090214 → 0.089862 | 0.164997 → 0.160221 | 0.186527 → 0.182155 |
| Moon | 1750–1800 | 0.072908 → 0.072661 | 0.121391 → 0.117797 | 0.140235 → 0.137015 |
| Moon | 1600–1800 | 0.095151 → 0.094892 | 0.188029 → 0.185160 | 0.209243 → 0.206559 |

Mean obliquity difference at first sample: 3.1165 arcmin; last sample: 1.5573 arcmin.

This is an in-sample coordinate sensitivity experiment, not an independent validation and not proof that a correction belongs in the exporter.
