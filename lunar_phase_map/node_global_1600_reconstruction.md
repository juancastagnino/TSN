# Approximate pre-global-node reconstruction: 1600–1800

Source SHA-256 `dee16d3a77d83ac111fbed8a20d460adfdf74cd099d16fe58e7270f40e8707f1`; 1600-06-21 00:00:00 to 1800-06-21 00:00:00; 73,049 samples.

Applies the inverse of the last known global-node rotation to rounded exported RA/Dec. Assumes the saved configuration and reference convention match the code; this is not a fresh simulator baseline and rounding limits precision. Compare against a direct A/B export when possible.

| Interval | Reconstructed 13-trial RA/Dec/separation RMS ° | Exported global-node RA/Dec/separation RMS ° |
|---|---:|---:|
| 1600–1650 | 0.111441/0.256621/0.278294 | 0.109660/0.244365/0.266312 |
| 1650–1700 | 0.104541/0.211056/0.233971 | 0.103616/0.199365/0.223051 |
| 1700–1750 | 0.092120/0.176951/0.198041 | 0.090214/0.164997/0.186527 |
| 1750–1800 | 0.074889/0.135253/0.153329 | 0.072908/0.121391/0.140235 |
| 1600–1800 | 0.096749/0.200001/0.220748 | 0.095151/0.188029/0.209243 |
