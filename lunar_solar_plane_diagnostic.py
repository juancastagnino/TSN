"""Estimate a semiannual, Earth-centred orientation against lunar residuals."""
import csv
import sys
from datetime import datetime
import numpy as np

def read(path):
    with open(path, newline='', encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))

moon, sun = read(sys.argv[1]), read(sys.argv[2])
if len(moon) != len(sun) or any(m['date'] != s['date'] for m,s in zip(moon,sun)):
    raise ValueError('Moon and Sun timestamps must match')
def angle(rows, key):
    return np.deg2rad(np.array([float(r[key]) for r in rows]))
ra, dec = angle(moon,'ty_ra_deg'), angle(moon,'ty_dec_deg')
sra, sdec = angle(sun,'ty_ra_deg'), angle(sun,'ty_dec_deg')
eps = np.deg2rad(23.4393)
longitude = np.arctan2(np.sin(sra)*np.cos(eps)+np.tan(sdec)*np.sin(eps),np.cos(sra))
# Model XZ Sun angle is approximately ecliptic longitude minus 90 degrees.
epoch=datetime(2000,6,21,12)
days=np.array([(datetime.fromisoformat(r['date'])-epoch).total_seconds()/86400 for r in moon])
node=-0.33780566*days/365.2425-np.deg2rad(-296)
phase = 2*(longitude-np.pi/2)-node
east = angle(moon,'dra_deg')*np.cos(dec)
north = angle(moon,'ddec_deg')
ex = np.stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)),axis=1)
nx = np.stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))),axis=1)
def design(x):
    return np.concatenate((x*np.cos(phase)[:,None],x*np.sin(phase)[:,None]),axis=1)
ex,nx=design(ex),design(nx)
dates=np.array([r['date'] for r in moon])
train=dates<'1900-06-21'
for name,columns in [('plane_axes',[0,1,3,4]),('three_axes',[0,1,2,3,4,5])]:
    e,n=ex[:,columns],nx[:,columns]
    coeff=np.linalg.lstsq(np.concatenate((e[train],n[train])), -np.concatenate((east[train],north[train])),rcond=None)[0]
    print(name,'coefficients degrees',np.rad2deg(coeff))
    for label,sel in [('1800-1900 fit',train),('1900-2000',(dates>='1900-06-21')&(dates<'2000-06-21')),('2000-2026',dates>='2000-06-21')]:
        for title,ee,nn in [('current',east[sel],north[sel]),('trial',east[sel]+e[sel]@coeff,north[sel]+n[sel]@coeff)]:
            print(label,title,'RA RMS deg',np.rad2deg(np.sqrt(np.mean((ee/np.cos(dec[sel]))**2))),'Dec RMS deg',np.rad2deg(np.sqrt(np.mean(nn**2))),'separation approx RMS deg',np.rad2deg(np.sqrt(np.mean(ee**2+nn**2))))
