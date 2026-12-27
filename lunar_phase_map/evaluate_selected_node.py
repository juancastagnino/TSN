"""Evaluate the previously selected pre-2026 nodal candidate on future data."""
import csv
import json
import sys
from datetime import datetime
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from lunar_residual_phase_map import metrics, rotate_directions

base = Path(sys.argv[1])
with (ROOT / 'lunar_phase_map/baseline_1882_2026/candidate_rotations.csv').open(encoding='utf-8', newline='') as f:
    candidate = next(row for row in csv.DictReader(f) if row['candidate'] == 'node')
coef = np.deg2rad(json.loads(candidate['coeff_deg']))
with (base / 'moon_apparent_of_date_residuals.csv').open(encoding='utf-8-sig', newline='') as f:
    rows = list(csv.DictReader(f))
dates = np.array([r['date'] for r in rows])
epoch = datetime(2000, 6, 21, 12)
years = np.array([(datetime.fromisoformat(x)-epoch).total_seconds()/86400/365.2425 for x in dates])
settings = json.loads((ROOT / 'src/settings/celestial-model.json').read_text(encoding='utf-8'))
lunar = next(b for b in settings['bodies'] if b['id'] == 'moon')['motion']
node = float(lunar['node']['speed'])*years - np.deg2rad(float(lunar['node']['startPos']))
ra, dec, ref_ra, ref_dec = [np.deg2rad(np.array([float(r[k]) for r in rows])) for k in ('ty_ra_deg','ty_dec_deg','jpl_ra_deg','jpl_dec_deg')]
omega = np.cos(node)[:,None]*coef[:3] + np.sin(node)[:,None]*coef[3:]
new_ra, new_dec = rotate_directions(ra, dec, omega)
print('Selected before inspecting future: incremental node-phase rotation, coefficients deg:', candidate['coeff_deg'])
for label, mask in [('1882–2000 fit', dates < '2000-06-21'), ('2000–2026 previously inspected', (dates >= '2000-06-21') & (dates < '2026-06-21')), ('2026–2112 future check', dates >= '2026-06-21'), ('1882–2112 full', np.ones(len(dates), dtype=bool))]:
    old = metrics(ra,dec,ref_ra,ref_dec,mask)
    new = metrics(new_ra,new_dec,ref_ra,ref_dec,mask)
    print(label, 'n', mask.sum(), 'RA/Dec/sep RMS before', *(f'{x:.6f}' for x in old[:3]), 'after', *(f'{x:.6f}' for x in new[:3]))
print('Approximate residual-domain prediction; no simulator export or topocentric/distance validation.')
