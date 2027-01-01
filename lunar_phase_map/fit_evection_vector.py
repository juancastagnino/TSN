"""Approximate 2D-M radial/tangential fit; validate using a simulator export."""
import csv
import json
import sys
from datetime import datetime
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = Path(sys.argv[1])
sys.path.insert(0, str(RESEARCH / 'scripts'))
from audit_moon_distance import read_jpl_moon, read_tychos_moon  # noqa: E402

def load(name):
    with (RESEARCH / 'reports' / name).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))

moon = load('moon_apparent_of_date_residuals.csv')
sun = load('sun_apparent_of_date_residuals.csv')
if len(moon) != len(sun) or any(a['date'] != b['date'] for a, b in zip(moon, sun)):
    raise SystemExit('Moon and Sun timestamps must match')
dates = [datetime.fromisoformat(row['date']) for row in moon]
cfg = json.loads((RESEARCH / 'scripts' / 'analysis_config.json').read_text(encoding='utf-8'))
ty = read_tychos_moon(RESEARCH / cfg['tychos'])
jpl = read_jpl_moon(RESEARCH / cfg['jpl'])
if any(date not in ty or date not in jpl for date in dates):
    raise SystemExit('Distance and angular timestamps must match')
distance = np.array([ty[d] for d in dates])
dr = np.array([ty[d] - jpl[d] for d in dates])
rad = lambda rows, field: np.deg2rad(np.array([float(row[field]) for row in rows]))
ra, dec = rad(moon, 'ty_ra_deg'), rad(moon, 'ty_dec_deg')
sra, sdec = rad(sun, 'ty_ra_deg'), rad(sun, 'ty_dec_deg')
eps = np.deg2rad(23.4393)
def ecliptic(a, d):
    x = np.cos(d)*np.cos(a)
    y = np.cos(d)*np.sin(a)*np.cos(eps) + np.sin(d)*np.sin(eps)
    z = -np.cos(d)*np.sin(a)*np.sin(eps) + np.sin(d)*np.cos(eps)
    return np.arctan2(y, x), np.arcsin(np.clip(z, -1, 1))
lon, lat = ecliptic(ra, dec)
solar, _ = ecliptic(sra, sdec)
settings = json.loads((ROOT / 'src/settings/celestial-model.json').read_text(encoding='utf-8'))
orbit = next(b for b in settings['bodies'] if b['id'] == 'moon')['motion']['orbit']
epoch = datetime(2000, 6, 21, 12)
years = np.array([(d-epoch).total_seconds() / 86400 / 365.2425 for d in dates])
M = float(orbit['speed'])*years - np.deg2rad(float(orbit['startPos']))
phase = 2*(lon-solar) - M
basis = np.column_stack((np.cos(phase), np.sin(phase)))
split = datetime(1997, 6, 21)
train = np.array([d < split for d in dates])
# World-XZ radial/tangential offsets rotate to equatorial axes; approximate
# this with the fixed-obliquity apparent ecliptic, without model-world vectors.
radial_factor = np.ones_like(lat)
radial = np.linalg.lstsq(basis[train]*radial_factor[train,None], -dr[train], rcond=None)[0]
tangent_eq = np.column_stack((-np.sin(lon), np.cos(lon)*np.cos(eps), np.cos(lon)*np.sin(eps)))
east = np.column_stack((-np.sin(ra),np.cos(ra),np.zeros(len(ra))))
north = np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
e = np.sum(east*tangent_eq,axis=1) / distance
n = np.sum(north*tangent_eq,axis=1) / distance
east_err = rad(moon,'dra_deg')*np.cos(dec)
north_err = rad(moon,'ddec_deg')
radial_e = np.zeros_like(distance)
radial_n = np.zeros_like(distance)
radial_shift = basis @ radial
A = np.vstack((basis[train]*e[train,None],basis[train]*n[train,None]))
tangent = np.linalg.lstsq(A,-np.concatenate(((east_err+radial_e*radial_shift)[train],(north_err+radial_n*radial_shift)[train])),rcond=None)[0]
print('radial cos/sin km:',radial,'tangential cos/sin km:',tangent)
for label, mask in [('fit',train),('later evaluation',~train)]:
    radial_new=dr+radial_factor*(basis@radial)
    east_new=east_err+radial_e*radial_shift+e*(basis@tangent)
    north_new=north_err+radial_n*radial_shift+n*(basis@tangent)
    rms=lambda x: np.sqrt(np.mean(x[mask]**2))
    print(label,'distance RMS km',rms(dr),'->',rms(radial_new),'Dec RMS deg',np.rad2deg(rms(north_err)),'->',np.rad2deg(rms(north_new)),'tangent sep RMS deg',np.rad2deg(rms(np.hypot(east_err,north_err))),'->',np.rad2deg(rms(np.hypot(east_new,north_new))))
print('Approximate phases and tangent-plane model; no independent holdout and no full simulator validation.')
