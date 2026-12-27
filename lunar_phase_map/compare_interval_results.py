"""Compare matching saved Moon/Sun residuals across fixed evaluation intervals."""
import csv
import sys
from pathlib import Path
import numpy as np

old, new = map(Path, sys.argv[1:3])
def read(directory, body):
    with (directory / f'{body}_apparent_of_date_residuals.csv').open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))
for body in ('moon', 'sun'):
    a, b = read(old, body), read(new, body)
    assert len(a) == len(b) and all(x['date'] == y['date'] for x, y in zip(a,b)), 'timestamps differ'
    assert all(x['jpl_ra_deg'] == y['jpl_ra_deg'] and x['jpl_dec_deg'] == y['jpl_dec_deg'] for x,y in zip(a,b)), 'JPL coordinates differ'
    if body == 'sun':
        print('Sun TYCHOS RA/Dec identical:', all(x['ty_ra_deg']==y['ty_ra_deg'] and x['ty_dec_deg']==y['ty_dec_deg'] for x,y in zip(a,b)))
        continue
    for label, lo, hi in [('1882–2000','1882-06-21','2000-06-21'),('2000–2026','2000-06-21','2026-06-21'),('2026–2112','2026-06-21','2112-06-22'),('1882–2112','1882-06-21','2112-06-22')]:
        aa = [x for x in a if lo <= x['date'][:10] < hi]
        bb = [x for x in b if lo <= x['date'][:10] < hi]
        def rms(rows, key): return float(np.sqrt(np.mean([float(r[key])**2 for r in rows])))
        print(label, len(aa), 'before', *(f'{rms(aa,k):.6f}' for k in ('dra_deg','ddec_deg','sep_deg')), 'after', *(f'{rms(bb,k):.6f}' for k in ('dra_deg','ddec_deg','sep_deg')))
print('All JPL coordinates and timestamps match exactly.')
