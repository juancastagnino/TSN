"""Fit a trial Earth-centred rotation modulated by twice the solar elongation."""
import csv
import sys
import numpy as np
from datetime import datetime

def read(path):
    with open(path, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))

moon, sun = read(sys.argv[1]), read(sys.argv[2])
if len(moon) != len(sun) or any(a['date'] != b['date'] for a,b in zip(moon,sun)):
    raise ValueError('Moon and Sun timestamps must match')

def angle(rows, key):
    return np.deg2rad(np.array([float(r[key]) for r in rows]))
ra, dec = angle(moon,'ty_ra_deg'), angle(moon,'ty_dec_deg')
sra, sdec = angle(sun,'ty_ra_deg'), angle(sun,'ty_dec_deg')
eps = np.deg2rad(23.4393)
def longitude(a,d):
    return np.arctan2(np.sin(a)*np.cos(eps)+np.tan(d)*np.sin(eps), np.cos(a))
elongation = longitude(ra,dec)-longitude(sra,sdec)
epoch = datetime(2000, 6, 21, 12)
days = np.array([(datetime.fromisoformat(r['date'])-epoch).total_seconds()/86400 for r in moon])
anomaly = 83.28521004*days/365.2425 - np.deg2rad(317.83)
east = angle(moon,'dra_deg') * np.cos(dec)
north = angle(moon,'ddec_deg')
ex = np.stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)),axis=1)
nx = np.stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))),axis=1)
mask=np.array([r['date']<'2013-06-21' for r in moon])
for phase_name,phase in [('2D',2*elongation),('M',anomaly),('2D-M',2*elongation-anomaly),('D',elongation)]:
 def design(x):
    return np.concatenate((x*np.cos(phase)[:,None],x*np.sin(phase)[:,None]),axis=1)
 xe,xn=design(ex),design(nx)
 coeff=np.linalg.lstsq(np.concatenate((xe[mask],xn[mask])), -np.concatenate((east[mask],north[mask])),rcond=None)[0]
 print(phase_name, 'coeff degrees:',np.rad2deg(coeff))
 for label,sel in [('train',mask),('holdout',~mask)]:
  for name,e,n in [('baseline',east[sel],north[sel]),('trial',east[sel]+xe[sel]@coeff,north[sel]+xn[sel]@coeff)]:
   print(label,name,'Dec RMS',np.rad2deg(np.sqrt(np.mean(n*n))),'tangent separation RMS',np.rad2deg(np.sqrt(np.mean(e*e+n*n))))
