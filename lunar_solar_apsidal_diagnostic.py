"""Fit one empirical periodic 3-D rotation to saved Moon/Sun residuals."""
import csv
import sys
from datetime import datetime
import numpy as np

def read(path):
    with open(path, newline='', encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))

moon, sun = read(sys.argv[1]), read(sys.argv[2])
if len(moon) != len(sun) or any(m['date'] != s['date'] for m, s in zip(moon, sun)):
    raise ValueError('Moon and Sun dates do not match')

def angle(rows, key):
    return np.deg2rad(np.array([float(row[key]) for row in rows]))

ra, dec = angle(moon, 'ty_ra_deg'), angle(moon, 'ty_dec_deg')
sra, sdec = angle(sun, 'ty_ra_deg'), angle(sun, 'ty_dec_deg')
eps = np.deg2rad(23.4393)
def longitude(a, d):
    return np.arctan2(np.sin(a)*np.cos(eps) + np.tan(d)*np.sin(eps), np.cos(a))

epoch = datetime(2000, 6, 21, 12)
days = np.array([(datetime.fromisoformat(r['date'])-epoch).total_seconds()/86400 for r in moon])
anomaly = 83.28521004*days/365.2425 - np.deg2rad(317.83)
phase = 2*(longitude(ra,dec)-longitude(sra,sdec)-anomaly)
east = angle(moon,'dra_deg') * np.cos(dec)
north = angle(moon,'ddec_deg')
ex = np.stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)),axis=1)
nx = np.stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))),axis=1)
def design(x):
    return np.concatenate((x*np.cos(phase)[:,None],x*np.sin(phase)[:,None]),axis=1)
ex, nx = design(ex), design(nx)
dates = np.array([r['date'] for r in moon])
train = dates < '1900-06-21'
coeff = np.linalg.lstsq(np.concatenate((ex[train],nx[train])), -np.concatenate((east[train],north[train])),rcond=None)[0]
print('Rotation cos/sin coefficient vectors (degrees):',np.rad2deg(coeff))
for label,sel in [('1800-1900 fit',train),('1900-2000 evaluation',(dates >= '1900-06-21') & (dates < '2000-06-21')),('2000-2026 evaluation',dates >= '2000-06-21')]:
    for name,e,n in [('current',east[sel],north[sel]),('trial',east[sel]+ex[sel]@coeff,north[sel]+nx[sel]@coeff)]:
        print(label,name,'Dec RMS deg',np.rad2deg(np.sqrt(np.mean(n*n))),'separation approx RMS deg',np.rad2deg(np.sqrt(np.mean(e*e+n*n))))
