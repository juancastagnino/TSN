"""Exploratory fit of distance-preserving rotations to lunar residuals."""
import csv
import sys
import numpy as np

with open(sys.argv[1], newline='', encoding='utf-8-sig') as stream:
    rows = list(csv.DictReader(stream))
ra = np.deg2rad(np.array([float(r['ty_ra_deg']) for r in rows]))
dec = np.deg2rad(np.array([float(r['ty_dec_deg']) for r in rows]))
dra = np.deg2rad(np.array([float(r['dra_deg']) for r in rows]))
ddec = np.deg2rad(np.array([float(r['ddec_deg']) for r in rows]))
# Tangent residual east/north, with infinitesimal equatorial rotation axes.
east = dra * np.cos(dec)
north = ddec
x = np.stack((-np.sin(dec)*np.cos(ra), -np.sin(dec)*np.sin(ra), np.cos(dec)), axis=1)
y = np.stack((np.sin(ra), -np.cos(ra), np.zeros(len(ra))), axis=1)
dates = np.array([r['date'] for r in rows])
train = dates < '2013-06-21'
matrix = np.concatenate((x[train], y[train]))
target = -np.concatenate((east[train], north[train]))
coeff = np.linalg.lstsq(matrix, target, rcond=None)[0]
print('fixed equatorial rotation fitted 2000-2013, degrees:', np.rad2deg(coeff))
for label, mask in [('train', train), ('holdout', ~train)]:
    e0, n0 = east[mask], north[mask]
    e1, n1 = e0 + x[mask] @ coeff, n0 + y[mask] @ coeff
    for name, e, n in [('baseline', e0, n0), ('rotation', e1, n1)]:
        print(label, name, 'Dec RMS deg', np.rad2deg(np.sqrt(np.mean(n*n))),
              'tangent separation RMS deg', np.rad2deg(np.sqrt(np.mean(e*e+n*n))))
